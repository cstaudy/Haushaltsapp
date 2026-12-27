Pod::Spec.new do |s|
  s.name = 'LohnCheckScanner'
  s.version = '0.2.0'
  s.summary = 'Local document extraction for LohnCheck'
  s.description = 'On-device PDF and image text extraction.'
  s.homepage = 'https://github.com/cstaudy/LohnCheck'
  s.license = { :type => 'Proprietary' }
  s.author = 'LohnCheck'
  s.source = { :git => '' }
  s.platform = :ios, '15.1'
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'PDFKit', 'Vision', 'ImageIO', 'CoreGraphics'
  s.source_files = '**/*.{h,m,mm,swift}'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
