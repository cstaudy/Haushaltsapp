import {preflightMobileBackup} from './backupPreflight.mjs';
import {readBackupDatabaseInventory,readBackupFileInventory} from './backupReadAdapters.mjs';
export async function preflightMobileBackupFromAdapters({db,fileSystem,manifest,hashBytes}={}){
 const databaseInventory=await readBackupDatabaseInventory({db});
 const paths=databaseInventory.documents.map(d=>d.relative_path);
 const fileInventory=await readBackupFileInventory({fileSystem,relativePaths:paths});
 return preflightMobileBackup({manifest,databaseInventory,fileInventory,hashBytes});
}

