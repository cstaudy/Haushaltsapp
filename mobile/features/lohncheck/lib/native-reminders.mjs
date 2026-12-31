import * as Notifications from 'expo-notifications';
import {Platform} from 'react-native';
import {createReminderService} from './local-reminders.mjs';
const channelId='lohncheck-local';
const allowed=p=>p.granted===true;
// No push registration, no remote token, no network API.
Notifications.setNotificationHandler({handleNotification:async()=>({shouldShowBanner:true,shouldShowList:true,shouldPlaySound:false,shouldSetBadge:false})});
async function channel(){if(Platform.OS==='android')await Notifications.setNotificationChannelAsync(channelId,{name:'LohnCheck Erinnerungen',importance:Notifications.AndroidImportance.DEFAULT});}
export const nativeReminders=createReminderService({
 permission:async()=>allowed(await Notifications.getPermissionsAsync()),
 request:async()=>{await channel();const p=await Notifications.getPermissionsAsync();return allowed(p)||(p.canAskAgain&&allowed(await Notifications.requestPermissionsAsync()));},
 list:()=>Notifications.getAllScheduledNotificationsAsync(),
 cancel:id=>Notifications.cancelScheduledNotificationAsync(id),
 schedule:async(date,content)=>{await channel();return Notifications.scheduleNotificationAsync({content,trigger:{type:Notifications.SchedulableTriggerInputTypes.DATE,date,...(Platform.OS==='android'?{channelId}:{})}});}
});
