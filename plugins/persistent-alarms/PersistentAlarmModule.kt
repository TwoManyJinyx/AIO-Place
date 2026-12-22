package com.twomanyjinyx.aioplace

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.uimanager.ViewManager
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

class PersistentAlarmModule(
  private val context: ReactApplicationContext,
) : ReactContextBaseJavaModule(context) {
  override fun getName() = "PersistentAlarmModule"

  @ReactMethod
  fun syncAlarms(alarms: ReadableArray, promise: Promise) {
    try {
      val alarmList = JSONArray()
      for (index in 0 until alarms.size()) {
        val alarm = alarms.getMap(index) ?: continue
        val id = alarm.getString("id") ?: continue
        val title = alarm.getString("title") ?: continue
        if (!alarm.hasKey("timestamp")) continue
        alarmList.put(
          JSONObject()
            .put("id", id)
            .put("title", title)
            .put("timestamp", alarm.getDouble("timestamp").toLong()),
        )
      }
      PersistentAlarmScheduler.schedule(context, alarmList)
      promise.resolve(null)
    } catch (error: SecurityException) {
      promise.reject("E_EXACT_ALARM_PERMISSION", error.message, error)
    } catch (error: JSONException) {
      promise.reject("E_SCHEDULE_ALARM", "Could not update persistent alarms.", error)
    }
  }
}

class PersistentAlarmPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(PersistentAlarmModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
