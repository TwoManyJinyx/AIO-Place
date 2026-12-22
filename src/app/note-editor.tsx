import { useFocusEffect, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Note, useAppData } from '@/components/app-data';
import { ActionButton, AppLoading, AppStorageError, Card, EmptyState, Page, PageHeader, palette, useThemedStyles } from '@/components/app-ui';
import { RichNoteBody } from '@/components/rich-note-body';
import { getScheduleTimeParts, isValidScheduleDate, ScheduleDateTimeFields, toStoredScheduleTime } from '@/components/schedule-fields';

type NoteDraft = {
  title: string;
  body: string;
  scheduledDate: string;
  scheduledHour: string;
  scheduledMinute: string;
  scheduledPeriod: 'AM' | 'PM';
};

const emptyDraft: NoteDraft = {
  title: '',
  body: '',
  scheduledDate: '',
  scheduledHour: '09',
  scheduledMinute: '00',
  scheduledPeriod: 'AM',
};

export default function NoteEditorScreen() {
  const { noteId, returnTo } = useLocalSearchParams<{ noteId?: string; returnTo?: string }>();
  const router = useRouter();
  const navigation = useNavigation();
  const { notes, ready, storageError, retryStorage } = useAppData();
  const [editorVisit, setEditorVisit] = useState(0);
  const editingNote = notes.find((note) => note.id === noteId);
  const returnPath = returnTo === '/' || returnTo === '/schedule' ? returnTo : '/notes';

  useEffect(() => navigation.addListener('focus', () => setEditorVisit((visit) => visit + 1)), [navigation]);

  if (storageError) return <AppStorageError message={storageError} onRetry={retryStorage} />;
  if (!ready) return <AppLoading />;
  if (noteId && !editingNote) {
    return (
      <Page>
        <PageHeader eyebrow="NOTES" title="Note not found" subtitle="It may have been deleted from another screen." />
        <Card>
          <EmptyState title="This note is unavailable" body="Return to your notebook to open another note." />
          <ActionButton label="Back" onPress={() => router.navigate(returnPath)} />
        </Card>
      </Page>
    );
  }

  return <NoteEditorForm key={`${noteId ?? 'new'}:${editorVisit}`} note={editingNote} returnPath={returnPath} />;
}

function NoteEditorForm({ note, returnPath }: { note?: Note; returnPath: '/' | '/schedule' | '/notes' }) {
  const router = useRouter();
  const { addNote, updateNote } = useAppData();
  const styles = useThemedStyles(baseStyles);
  const time = getScheduleTimeParts(note?.scheduledTime ?? '09:00');
  const [title, setTitle] = useState(note?.title ?? emptyDraft.title);
  const [body, setBody] = useState(note?.body ?? emptyDraft.body);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [previewMode, setPreviewMode] = useState(false);
  const [scheduledDate, setScheduledDate] = useState(note?.scheduledDate ?? emptyDraft.scheduledDate);
  const [scheduledHour, setScheduledHour] = useState(time.hour);
  const [scheduledMinute, setScheduledMinute] = useState(time.minute);
  const [scheduledPeriod, setScheduledPeriod] = useState<NoteDraft['scheduledPeriod']>(time.period);
  const [error, setError] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const isDirty = title !== (note?.title ?? emptyDraft.title)
    || body !== (note?.body ?? emptyDraft.body)
    || scheduledDate !== (note?.scheduledDate ?? emptyDraft.scheduledDate)
    || scheduledHour !== time.hour
    || scheduledMinute !== time.minute
    || scheduledPeriod !== time.period;

  const leaveEditor = useCallback(() => {
    router.navigate(returnPath);
  }, [router, returnPath]);

  const requestLeave = useCallback(() => {
    if (!isDirty) {
      leaveEditor();
      return;
    }
    setConfirmDiscard(true);
  }, [isDirty, leaveEditor]);

  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      requestLeave();
      return true;
    });
    return () => subscription.remove();
  }, [requestLeave]));

  if (confirmDiscard) {
    return (
      <Page>
        <PageHeader eyebrow="UNSAVED NOTE" title="Discard your edits?" subtitle="Your changes have not been saved yet." />
        <Card style={styles.confirmCard}>
          <Text style={styles.confirmHint}>Keep editing to return to your note, or discard the unsaved changes.</Text>
          <ActionButton label="Keep editing" onPress={() => setConfirmDiscard(false)} secondary />
          <ActionButton label="Discard changes" onPress={leaveEditor} />
        </Card>
      </Page>
    );
  }

  function formatSelection(before: string, after = before) {
    const start = Math.min(selection.start, body.length);
    const end = Math.min(Math.max(selection.end, start), body.length);
    const selectedText = body.slice(start, end);
    const replacement = selectedText ? `${before}${selectedText}${after}` : `${before}${after}`;
    setBody(`${body.slice(0, start)}${replacement}${body.slice(end)}`);
    const innerStart = start + before.length;
    setSelection(selectedText
      ? { start: innerStart, end: innerStart + selectedText.length }
      : { start: innerStart, end: innerStart });
  }

  function formatLine(prefix: string) {
    const cursor = Math.min(selection.start, body.length);
    const lineStart = body.lastIndexOf('\n', cursor - 1) + 1;
    setBody(`${body.slice(0, lineStart)}${prefix}${body.slice(lineStart)}`);
    setSelection({ start: selection.start + prefix.length, end: selection.end + prefix.length });
  }

  function saveNote() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Give your note a title.');
      return;
    }
    if (scheduledDate && !isValidScheduleDate(scheduledDate)) {
      setError('Enter a real date in YYYY-MM-DD format.');
      return;
    }
    const scheduledTime = toStoredScheduleTime(scheduledHour, scheduledMinute, scheduledPeriod);
    if (scheduledDate && !scheduledTime) {
      setError('Enter a valid time using the hour, minute, and AM/PM controls.');
      return;
    }
    const schedule = {
      scheduledDate: scheduledDate || undefined,
      scheduledTime: scheduledDate ? scheduledTime ?? undefined : undefined,
    };
    if (note) {
      updateNote(note.id, { title: trimmedTitle, body: body.trim(), ...schedule });
    } else {
      addNote({ title: trimmedTitle, body: body.trim(), ...schedule });
    }
    leaveEditor();
  }

  const wordCount = body.trim() ? body.trim().split(/\s+/).length : 0;

  return (
    <Page>
      <PageHeader
        eyebrow={note ? 'EDIT NOTE' : 'NEW NOTE'}
        title={note ? 'Make a quick update' : 'What’s on your mind?'}
        subtitle="Format your thoughts and add a calendar reminder if useful."
        action={(
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back from note editor"
            onPress={requestLeave}
            style={styles.backButton}>
            <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={palette.green} size={19} />
          </Pressable>
        )}
      />

      <Card style={styles.editorCard}>
        <Text style={styles.fieldLabel}>Title</Text>
        <TextInput
          accessibilityLabel="Note title"
          value={title}
          onChangeText={setTitle}
          placeholder="A clear title"
          placeholderTextColor="#89968E"
          style={styles.input}
          maxLength={100}
        />

        <View style={styles.noteLabelRow}>
          <Text style={styles.fieldLabel}>Note</Text>
          <Text style={styles.noteCount}>{wordCount} words · {body.length.toLocaleString()}/10,000</Text>
        </View>
        <View style={styles.editorToolbar}>
          <Pressable accessibilityRole="button" accessibilityLabel="Bold" onPress={() => formatSelection('**')} style={styles.toolButton}><Text style={styles.boldTool}>B</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Italic" onPress={() => formatSelection('*')} style={styles.toolButton}><Text style={styles.italicTool}>I</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Underline" onPress={() => formatSelection('<u>', '</u>')} style={styles.toolButton}><Text style={styles.underlineTool}>U</Text></Pressable>
          <View style={styles.toolbarDivider} />
          <Pressable accessibilityRole="button" accessibilityLabel="Heading" onPress={() => formatLine('## ')} style={styles.toolButton}><Text style={styles.headingTool}>H</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Bullet list" onPress={() => formatLine('- ')} style={styles.toolButton}><Text style={styles.toolbarText}>•</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Numbered list" onPress={() => formatLine('1. ')} style={styles.toolButton}><Text style={styles.toolbarText}>1.</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Checklist item" onPress={() => formatLine('- [ ] ')} style={styles.toolButton}><Text style={styles.toolbarText}>☐</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Inline code" onPress={() => formatSelection('`')} style={styles.toolButton}><Text style={styles.codeTool}>{'</>'}</Text></Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: previewMode }}
            accessibilityLabel={previewMode ? 'Edit note formatting' : 'Preview note formatting'}
            onPress={() => setPreviewMode((showing) => !showing)}
            style={[styles.previewButton, previewMode && styles.previewButtonSelected]}>
            <Text style={[styles.previewButtonText, previewMode && styles.previewButtonTextSelected]}>{previewMode ? 'Edit' : 'Preview'}</Text>
          </Pressable>
        </View>
        {previewMode ? (
          <View style={styles.previewBox}>
            <RichNoteBody body={body || 'Your formatted note will appear here.'} />
          </View>
        ) : (
          <TextInput
            accessibilityLabel="Note content"
            value={body}
            onChangeText={setBody}
            onSelectionChange={(event) => setSelection(event.nativeEvent.selection)}
            selection={selection}
            placeholder="Write a thought, then select text to format…"
            placeholderTextColor="#89968E"
            multiline
            textAlignVertical="top"
            style={styles.bodyInput}
            maxLength={10000}
          />
        )}

        <View style={styles.scheduleHeading}>
          <Text style={styles.fieldLabel}>Add to calendar</Text>
          <Text style={styles.optional}>Optional</Text>
        </View>
        <ScheduleDateTimeFields
          date={scheduledDate}
          hour={scheduledHour}
          minute={scheduledMinute}
          period={scheduledPeriod}
          onDateChange={setScheduledDate}
          onHourChange={setScheduledHour}
          onMinuteChange={setScheduledMinute}
          onPeriodChange={setScheduledPeriod}
        />
        <Text style={styles.scheduleHint}>A linked note appears on this date in your schedule. Alerts follow your schedule-alert settings.</Text>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <View style={styles.saveRow}>
          <Text style={styles.saveStatus}>{isDirty ? 'Unsaved changes' : note ? 'Saved on this device' : 'New draft'}</Text>
          <ActionButton label={note ? 'Save changes' : 'Create note'} onPress={saveNote} />
        </View>
      </Card>
    </Page>
  );
}

const baseStyles = StyleSheet.create({
  backButton: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.paleGreen },
  editorCard: { gap: 12, padding: 18 },
  confirmCard: { gap: 12, padding: 18 },
  confirmHint: { color: palette.muted, fontSize: 12, lineHeight: 18 },
  fieldLabel: { color: palette.ink, fontSize: 12, fontWeight: '700' },
  noteLabelRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  noteCount: { color: palette.muted, fontSize: 10 },
  input: { minHeight: 45, borderWidth: 1, borderColor: palette.line, backgroundColor: '#FBFCFA', borderRadius: 11, paddingHorizontal: 12, color: palette.ink, fontSize: 13 },
  bodyInput: { minHeight: 300, borderWidth: 1, borderColor: palette.line, backgroundColor: '#FBFCFA', borderRadius: 11, paddingHorizontal: 12, paddingVertical: 11, color: palette.ink, fontSize: 13, lineHeight: 19 },
  editorToolbar: { minHeight: 40, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 3, padding: 4, borderWidth: 1, borderColor: palette.line, borderBottomWidth: 0, backgroundColor: '#F4F6F3', borderTopLeftRadius: 10, borderTopRightRadius: 10 },
  toolButton: { minWidth: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 7 },
  boldTool: { color: palette.ink, fontSize: 15, fontWeight: '900' },
  italicTool: { color: palette.ink, fontSize: 15, fontWeight: '700', fontStyle: 'italic' },
  underlineTool: { color: palette.ink, fontSize: 14, fontWeight: '700', textDecorationLine: 'underline' },
  headingTool: { color: palette.ink, fontSize: 14, fontWeight: '900' },
  toolbarText: { color: palette.ink, fontSize: 14, fontWeight: '700' },
  codeTool: { color: palette.ink, fontSize: 10, fontWeight: '800' },
  toolbarDivider: { width: 1, height: 20, backgroundColor: palette.line, marginHorizontal: 3 },
  previewButton: { minHeight: 29, marginLeft: 'auto', paddingHorizontal: 8, justifyContent: 'center', borderRadius: 7, backgroundColor: palette.paleGreen },
  previewButtonSelected: { backgroundColor: palette.green },
  previewButtonText: { color: palette.green, fontSize: 10, fontWeight: '700' },
  previewButtonTextSelected: { color: palette.white },
  previewBox: { minHeight: 300, overflow: 'scroll', borderWidth: 1, borderColor: palette.line, backgroundColor: '#FBFCFA', borderRadius: 11, paddingHorizontal: 12, paddingVertical: 11 },
  scheduleHeading: { flexDirection: 'row', alignItems: 'baseline', gap: 7, marginTop: 4 },
  optional: { color: palette.muted, fontSize: 10 },
  scheduleHint: { color: palette.muted, fontSize: 10, lineHeight: 15 },
  error: { color: palette.red, fontSize: 11 },
  saveRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 3 },
  saveStatus: { flex: 1, color: palette.muted, fontSize: 10 },
});
