const fs = require('node:fs');
const path = require('node:path');
const { withInfoPlist, withEntitlementsPlist, withDangerousMod, withXcodeProject } = require('expo/config-plugins');

const TARGET = 'GroveMonitor';
const REPORT = 'GroveReport';
const WIDGET = 'GroveWidgets';
const unquote = value => typeof value === 'string' ? value.replace(/^"|"$/g, '') : value;
function withGroveFocus(config) {
  const bundle = config.ios?.bundleIdentifier;
  if (!bundle) throw new Error('Grove requires ios.bundleIdentifier before prebuild.');
  const group = `group.${bundle}.focus`, extensionBundle = `${bundle}.monitor`;
  const entitlements = { 'com.apple.developer.family-controls': true, 'com.apple.security.application-groups': [group] };
  config = withInfoPlist(config, mod => { mod.modResults.GroveAppGroup = group; mod.modResults.NSSupportsLiveActivities = true; return mod; });
  config = withEntitlementsPlist(config, mod => {
    mod.modResults['com.apple.developer.family-controls'] = true;
    mod.modResults['com.apple.security.application-groups'] = [...new Set([...(mod.modResults['com.apple.security.application-groups'] || []), group])];
    return mod;
  });
  config.extra = config.extra || {};
  const eas = config.extra.eas = config.extra.eas || {};
  const build = eas.build = eas.build || {};
  const experimental = build.experimental = build.experimental || {};
  const ios = experimental.ios = experimental.ios || {};
  ios.appExtensions = [...(ios.appExtensions || []).filter(e => ![TARGET, REPORT, WIDGET].includes(e.targetName)), { targetName: TARGET, bundleIdentifier: extensionBundle, entitlements }, { targetName: REPORT, bundleIdentifier: `${bundle}.report`, entitlements }, { targetName: WIDGET, bundleIdentifier: `${bundle}.widgets`, entitlements: { 'com.apple.security.application-groups': [group] } }];
  config = withDangerousMod(config, ['ios', async mod => {
    const root = mod.modRequest.projectRoot, dir = path.join(mod.modRequest.platformProjectRoot, TARGET);
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(path.join(root, 'native-templates/GroveMonitor.swift'), path.join(dir, 'GroveMonitor.swift'));
    fs.copyFileSync(path.join(root, 'modules/grove-focus/ios/GroveShieldState.swift'), path.join(dir, 'GroveShieldState.swift'));
    // Use Expo's own plist serializer, preserving XML escaping of generated identifiers.
    const plist = require('@expo/plist');
    const info = {
      CFBundleDisplayName: 'Grove focus monitor', CFBundleExecutable: '$(EXECUTABLE_NAME)',
      CFBundleIdentifier: '$(PRODUCT_BUNDLE_IDENTIFIER)', CFBundleInfoDictionaryVersion: '6.0',
      CFBundleName: '$(PRODUCT_NAME)', CFBundlePackageType: 'XPC!',
      CFBundleShortVersionString: config.version || '0.2.0', CFBundleVersion: config.ios?.buildNumber || '1',
      GroveAppGroup: group,
      NSExtension: { NSExtensionPointIdentifier: 'com.apple.deviceactivity.monitor-extension', NSExtensionPrincipalClass: '$(PRODUCT_MODULE_NAME).GroveMonitor' },
    };
    const serialize = plist.default?.build || plist.build;
    fs.writeFileSync(path.join(dir, 'Info.plist'), serialize(info));
    fs.writeFileSync(path.join(dir, `${TARGET}.entitlements`), serialize(entitlements));
    const reportDir = path.join(mod.modRequest.platformProjectRoot, REPORT);
    fs.mkdirSync(reportDir, { recursive: true });
    fs.copyFileSync(path.join(root, 'native-templates/GroveReport.swift'), path.join(reportDir, 'GroveReport.swift'));
    fs.writeFileSync(path.join(reportDir, 'Info.plist'), serialize({ ...info, CFBundleDisplayName: 'Grove private usage report', NSExtension: { NSExtensionPointIdentifier: 'com.apple.deviceactivityui.report-extension' } }));
    fs.writeFileSync(path.join(reportDir, `${REPORT}.entitlements`), serialize(entitlements));
    const widgetDir = path.join(mod.modRequest.platformProjectRoot, WIDGET);
    fs.mkdirSync(widgetDir, { recursive: true });
    fs.copyFileSync(path.join(root, 'native-templates/GroveWidgets.swift'), path.join(widgetDir, 'GroveWidgets.swift'));
    fs.copyFileSync(path.join(root, 'modules/grove-focus/ios/GroveWidgetModel.swift'), path.join(widgetDir, 'GroveWidgetModel.swift'));
    fs.writeFileSync(path.join(widgetDir, 'Info.plist'), serialize({ ...info, CFBundleDisplayName: 'A little Grove', NSExtension: { NSExtensionPointIdentifier: 'com.apple.widgetkit-extension' } }));
    fs.writeFileSync(path.join(widgetDir, `${WIDGET}.entitlements`), serialize({ 'com.apple.security.application-groups': [group] }));
    return mod;
  }]);
  return withXcodeProject(config, mod => {
    const project = mod.modResults;
    for (const [name, identifier, sources] of [[TARGET, extensionBundle, ['GroveMonitor.swift', 'GroveShieldState.swift']], [REPORT, `${bundle}.report`, ['GroveReport.swift']], [WIDGET, `${bundle}.widgets`, ['GroveWidgets.swift', 'GroveWidgetModel.swift']]]) {
    const existing = Object.entries(project.pbxNativeTargetSection()).find(([key, value]) => !key.endsWith('_comment') && unquote(value.name) === name);
    if (existing) continue;
    const target = project.addTarget(name, 'app_extension', name, identifier);
    const groupRef = project.addPbxGroup([], name, name);
    project.addToPbxGroup(groupRef.uuid, project.getFirstProject().firstProject.mainGroup);
    project.addBuildPhase([], 'PBXSourcesBuildPhase', 'Sources', target.uuid);
    project.addBuildPhase([], 'PBXFrameworksBuildPhase', 'Frameworks', target.uuid);
    for (const source of sources) project.addSourceFile(source, { target: target.uuid }, groupRef.uuid);
    project.addFile('Info.plist', groupRef.uuid);
    project.addFile(`${name}.entitlements`, groupRef.uuid);
    const lists = project.pbxXCConfigurationList(), listId = unquote(target.pbxNativeTarget.buildConfigurationList);
    const list = lists[listId];
    for (const entry of list.buildConfigurations) {
      const settings = project.pbxXCBuildConfigurationSection()[entry.value].buildSettings;
      Object.assign(settings, {
        INFOPLIST_FILE: `"${name}/Info.plist"`, CODE_SIGN_ENTITLEMENTS: `"${name}/${name}.entitlements"`,
        PRODUCT_BUNDLE_IDENTIFIER: `"${identifier}"`, PRODUCT_MODULE_NAME: name,
        IPHONEOS_DEPLOYMENT_TARGET: '16.4', SWIFT_VERSION: '5.0', GENERATE_INFOPLIST_FILE: 'NO',
        APPLICATION_EXTENSION_API_ONLY: 'YES', SKIP_INSTALL: 'YES', TARGETED_DEVICE_FAMILY: '"1,2"',
        CLANG_ENABLE_MODULES: 'YES', CODE_SIGN_STYLE: 'Automatic',
      });
      if (config.ios?.appleTeamId) settings.DEVELOPMENT_TEAM = config.ios.appleTeamId;
    }
    }
    return mod;
  });
}
module.exports = withGroveFocus;
