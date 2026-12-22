package com.twomanyjinyx.aioplace

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build

class PersistentAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    if (intent?.action != PersistentAlarmScheduler.ACTION_FIRE) return
    val alarmId = intent.getStringExtra(PersistentAlarmScheduler.EXTRA_ALARM_ID) ?: return
    val title = intent.getStringExtra(PersistentAlarmScheduler.EXTRA_ALARM_TITLE) ?: "Schedule alarm"
    val serviceIntent = PersistentAlarmService.startIntent(context, alarmId, title)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      context.startForegroundService(serviceIntent)
    } else {
      context.startService(serviceIntent)
    }
  }
}
