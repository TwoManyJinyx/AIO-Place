package com.twomanyjinyx.aioplace

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class PersistentAlarmBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    if (intent?.action !in setOf(
        Intent.ACTION_BOOT_COMPLETED,
        Intent.ACTION_MY_PACKAGE_REPLACED,
        ACTION_EXACT_ALARM_PERMISSION_STATE_CHANGED,
      )
    ) return
    PersistentAlarmScheduler.restoreStoredAlarms(context)
  }

  companion object {
    private const val ACTION_EXACT_ALARM_PERMISSION_STATE_CHANGED =
      "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED"
  }
}
