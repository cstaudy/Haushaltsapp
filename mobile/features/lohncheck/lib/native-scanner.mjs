import {requireOptionalNativeModule} from 'expo';
import {Platform} from 'react-native';
import {scannerMode} from './scanner-import.mjs';
const module=['ios','android'].includes(Platform.OS)?requireOptionalNativeModule('LohnCheckScanner'):null;
export const nativeScannerMode=scannerMode(Platform.OS,Platform.Version,module);
export const nativeScanner=nativeScannerMode?{mode:nativeScannerMode,extractPage:(...args)=>module.extractPage(...args)}:null;
