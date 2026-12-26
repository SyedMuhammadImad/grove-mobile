Pod::Spec.new do |s|
  s.name = 'GroveFocus'
  s.version = '0.4.0'
  s.summary = 'User-authorized focus shields for Grove'
  s.description = 'Local Screen Time integration. Requires Family Controls authorization.'
  s.license = { :type => 'MIT' }
  s.author = 'Grove'
  s.homepage = 'https://example.invalid/grove-local-module'
  s.platforms = { :ios => '16.4' }
  s.source = { :path => '.' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.{h,m,mm,swift}'
  s.swift_version = '5.0'
end
