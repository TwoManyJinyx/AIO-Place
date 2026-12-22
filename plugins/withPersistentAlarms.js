const fs = require('fs');
const path = require('path');
const {
  createRunOncePlugin,
  withAndroidManifest,
  withDangerousMod,
  withMainApplication,
} = require('@expo/config-plugins');

const androidName = 'android:name';
const nativeFiles = [
  'PersistentAlarmActivity.kt',
  'PersistentAlarmBootReceiver.kt',
  'PersistentAlarmModule.kt',
  'PersistentAlarmReceiver.kt',
  'PersistentAlarmScheduler.kt',
  'PersistentAlarmService.kt',
];
const permissions = [
  'android.permission.FOREGROUND_SERVICE',
  'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.USE_FULL_SCREEN_INTENT',
];

function ensureManifestEntry(entries, name, attributes = {}, children = {}) {
  const entry = entries.find((item) => item.$?.[androidName] === name);
  if (entry) {
    Object.assign(entry.$, attributes, { [androidName]: name });
    Object.assign(entry, children);
  } else {
    entries.push({ $: { ...attributes, [androidName]: name }, ...children });
  }
}

function withPersistentAlarms(config) {
  config = withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;
    manifest['uses-permission'] ??= [];
    for (const permission of permissions) {
      ensureManifestEntry(manifest['uses-permission'], permission);
    }

    const application = manifest.application?.[0];
    if (!application) throw new Error('The Android application manifest entry is missing.');
    application.activity ??= [];
    application.service ??= [];
    application.receiver ??= [];
    ensureManifestEntry(application.activity, '.PersistentAlarmActivity', {
      'android:excludeFromRecents': 'true',
      'android:exported': 'false',
      'android:launchMode': 'singleTop',
      'android:showWhenLocked': 'true',
      'android:turnScreenOn': 'true',
      'android:theme': '@android:style/Theme.Material.NoActionBar',
    });
    ensureManifestEntry(application.service, '.PersistentAlarmService', {
      'android:exported': 'false',
      'android:foregroundServiceType': 'mediaPlayback',
    });
    ensureManifestEntry(application.receiver, '.PersistentAlarmReceiver', {
      'android:enabled': 'true',
      'android:exported': 'false',
    });
    ensureManifestEntry(application.receiver, '.PersistentAlarmBootReceiver', {
      'android:enabled': 'true',
      'android:exported': 'true',
    }, {
      'intent-filter': [{
        action: [
          { $: { [androidName]: 'android.intent.action.BOOT_COMPLETED' } },
          { $: { [androidName]: 'android.intent.action.MY_PACKAGE_REPLACED' } },
          { $: { [androidName]: 'android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED' } },
        ],
      }],
    });
    return modConfig;
  });

  config = withMainApplication(config, (modConfig) => {
    const marker = 'add(PersistentAlarmPackage())';
    if (!modConfig.modResults.contents.includes(marker)) {
      const packageList = /(PackageList\(this\)\.packages\.apply\s*\{)/;
      if (!packageList.test(modConfig.modResults.contents)) {
        throw new Error('Could not register the persistent alarm Android package.');
      }
      modConfig.modResults.contents = modConfig.modResults.contents.replace(
        packageList,
        `$1\n          ${marker}`,
      );
    }
    return modConfig;
  });

  return withDangerousMod(config, ['android', async (modConfig) => {
    const projectRoot = modConfig.modRequest.projectRoot;
    const sourceDirectory = path.join(projectRoot, 'plugins', 'persistent-alarms');
    const packageDirectory = path.join(
      projectRoot,
      'android',
      'app',
      'src',
      'main',
      'java',
      'com',
      'twomanyjinyx',
      'aioplace',
    );
    await fs.promises.mkdir(packageDirectory, { recursive: true });
    await Promise.all(nativeFiles.map((file) =>
      fs.promises.copyFile(path.join(sourceDirectory, file), path.join(packageDirectory, file)),
    ));
    return modConfig;
  }]);
}

module.exports = createRunOncePlugin(withPersistentAlarms, 'with-persistent-alarms', '1.0.0');
