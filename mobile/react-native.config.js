module.exports = {
  dependencies: {
    'react-native-svg': {
      platforms: {
        android: {
          sourceDir: './node_modules/react-native-svg/android',
          packageImportPath: 'import com.horcrux.svg.SvgPackage;',
          packageInstance: 'new SvgPackage()',
          componentDescriptors: [
            'RNSVGCircleComponentDescriptor', 'RNSVGClipPathComponentDescriptor', 'RNSVGDefsComponentDescriptor',
            'RNSVGGroupComponentDescriptor', 'RNSVGPathComponentDescriptor', 'RNSVGRectComponentDescriptor',
            'RNSVGSvgViewAndroidComponentDescriptor', 'RNSVGTextComponentDescriptor', 'RNSVGUseComponentDescriptor',
          ],
          cmakeListsPath: './node_modules/react-native-svg/android/src/main/jni/CMakeLists.txt',
        },
      },
    },
  },
};
