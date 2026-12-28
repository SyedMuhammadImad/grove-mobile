"""Execute actual Kotlin domain/widget models; does not emulate Android services."""
import argparse, json, subprocess, tempfile
from pathlib import Path
p = argparse.ArgumentParser()
p.add_argument('--compiler-dir', required=True)
p.add_argument('--java', default='java')
p.add_argument('--work-dir', help='Existing writable parent directory for isolated compiler output')
args = p.parse_args()
root = Path(__file__).resolve().parent.parent
compiler = Path(args.compiler_dir).resolve()
source = root / 'modules/grove-focus/android/src/main/java/expo/modules/grovefocus'
temporary_parent = Path(args.work_dir).resolve() if args.work_dir else Path(tempfile.gettempdir()).resolve()
if not temporary_parent.is_dir():
    p.error('--work-dir must name an existing directory')
with tempfile.TemporaryDirectory(prefix='grove-native-models-', dir=temporary_parent) as temporary:
    # Verify the exact cleanup target remains beneath the requested parent.
    if Path(temporary).resolve().parent != temporary_parent:
        raise RuntimeError('Unexpected compiler temporary-directory location')
    jar = Path(temporary) / 'models.jar'
    stdlib = compiler / 'kotlin-stdlib-2.1.20.jar'
    annotation = compiler / 'annotations-13.0.jar'
    command = [args.java, '-cp', str(compiler / '*'), 'org.jetbrains.kotlin.cli.jvm.K2JVMCompiler', '-no-stdlib', '-no-reflect',
               '-classpath', str(stdlib) + ';' + str(annotation), '-d', str(jar), str(root / 'modules/grove-focus/android/src/test/java/expo/modules/grovefocus/SiteRules.kt'), str(source / 'WidgetTimer.kt'), str(root / 'tests/native/NativeModelsTest.kt')]
    subprocess.run(command, check=True)
    subprocess.run([args.java, '-cp', str(jar) + ';' + str(stdlib), 'expo.modules.grovefocus.NativeModelsTestKt'], check=True)
