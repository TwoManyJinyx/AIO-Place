import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Note, useAppData } from '@/components/app-data';
import { ActionButton, AppLoading, AppStorageError, Card, EmptyState, Page, PageHeader, palette, SectionTitle, useThemedStyles } from '@/components/app-ui';
import { RichNoteBody } from '@/components/rich-note-body';
import { displayScheduleTime } from '@/components/schedule-fields';

function formatNoteDate(value: number) {
  return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatScheduledDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: year === new Date().getFullYear() ? undefined : 'numeric',
  });
}

export default function NotesScreen() {
  const router = useRouter();
  const { notes, updateNote, deleteNote, ready, storageError, retryStorage } = useAppData();
  const styles = useThemedStyles(baseStyles);
  const [query, setQuery] = useState('');
  const [noteAction, setNoteAction] = useState<Note | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const searchText = query.trim().toLocaleLowerCase();
  const visibleNotes = [...notes]
    .filter((note) =>
      !searchText ||
      note.title.toLocaleLowerCase().includes(searchText) ||
      note.body.toLocaleLowerCase().includes(searchText),
    )
    .sort((left, right) =>
      Number(right.pinned) - Number(left.pinned) || right.updatedAt - left.updatedAt,
    );

  if (storageError) return <AppStorageError message={storageError} onRetry={retryStorage} />;
  if (!ready) return <AppLoading />;

  function openNewNote() {
    router.push({ pathname: '/note-editor', params: { returnTo: '/notes' } });
  }

  function openEditNote(note: Note) {
    setNoteAction(null);
    router.push({ pathname: '/note-editor', params: { noteId: note.id, returnTo: '/notes' } });
  }

  return (
    <Page>
      <PageHeader eyebrow="NOTES" title="Your notebook" subtitle="Keep ideas close and put reminders on your calendar." />

      <Card style={styles.summaryCard}>
        <View style={styles.summaryCopy}>
          <Text style={styles.summaryLabel}>NOTES</Text>
          <Text style={styles.summaryValue}>{notes.length}</Text>
          <Text style={styles.summaryHint}>{notes.filter((note) => note.pinned).length} pinned · saved on this device</Text>
        </View>
        <ActionButton label="＋ New note" onPress={openNewNote} compact />
      </Card>

      <View style={styles.searchBox}>
        <SymbolView name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }} tintColor={palette.muted} size={16} />
        <TextInput
          accessibilityLabel="Search notes"
          value={query}
          onChangeText={setQuery}
          placeholder="Search your notes"
          placeholderTextColor="#89968E"
          style={styles.searchInput}
        />
        {query ? <Pressable onPress={() => setQuery('')} accessibilityLabel="Clear search"><Text style={styles.clearSearch}>×</Text></Pressable> : null}
      </View>

      <SectionTitle title="All notes" action={<Text style={styles.noteCount}>{visibleNotes.length}</Text>} />
      {visibleNotes.length ? (
        <View style={styles.noteGrid}>
          {visibleNotes.map((note) => (
            <Card key={note.id} style={styles.noteCard}>
              <View style={styles.noteTop}>
                <Pressable onPress={() => openEditNote(note)} style={styles.noteMain}>
                  <Text style={styles.noteTitle} numberOfLines={2}>{note.title}</Text>
                  <RichNoteBody body={note.body || 'No details yet.'} style={styles.noteBody} numberOfLines={5} />
                </Pressable>
                <View style={styles.noteActions}>
                  <Pressable onPress={() => updateNote(note.id, { pinned: !note.pinned })} accessibilityRole="button" accessibilityLabel={note.pinned ? 'Unpin note' : 'Pin note'} style={styles.iconButton}>
                    <SymbolView name={{ ios: note.pinned ? 'pin.fill' : 'pin', android: note.pinned ? 'keep' : 'keep_off', web: note.pinned ? 'keep' : 'keep_off' }} tintColor={note.pinned ? palette.orange : palette.muted} size={17} />
                  </Pressable>
                  <Pressable onPress={() => { setNoteAction(note); setConfirmDelete(false); }} accessibilityRole="button" accessibilityLabel={`Options for ${note.title}`} style={styles.iconButton}>
                    <SymbolView name={{ ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' }} tintColor={palette.muted} size={19} />
                  </Pressable>
                </View>
              </View>
              <View style={styles.noteFooter}>
                <Text style={styles.updatedText}>Edited {formatNoteDate(note.updatedAt)}</Text>
                {note.scheduledDate ? (
                  <View style={styles.scheduleBadge}>
                    <SymbolView name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }} tintColor={palette.green} size={13} />
                    <Text style={styles.scheduleBadgeText}>{formatScheduledDate(note.scheduledDate)} · {displayScheduleTime(note.scheduledTime ?? '09:00')}</Text>
                  </View>
                ) : (
                  <Pressable onPress={() => openEditNote(note)} style={styles.linkScheduleButton}>
                    <SymbolView name={{ ios: 'calendar.badge.plus', android: 'event', web: 'event' }} tintColor={palette.green} size={13} />
                    <Text style={styles.linkScheduleText}>Schedule</Text>
                  </Pressable>
                )}
              </View>
            </Card>
          ))}
        </View>
      ) : (
        <Card>
          <EmptyState
            title={notes.length ? 'No notes found' : 'Start with a blank page'}
            body={notes.length ? 'Try a different title or keyword.' : 'Capture an idea, then add a date to put it on your calendar.'}
          />
          {!notes.length ? <ActionButton label="Write a note" onPress={openNewNote} /> : null}
        </Card>
      )}

      <Modal visible={!!noteAction} transparent animationType="fade" onRequestClose={() => { setNoteAction(null); setConfirmDelete(false); }}>
        <View style={styles.modalBackdrop}>
          <View style={styles.actionCard}>
            <Text style={styles.eyebrow}>{confirmDelete ? 'DELETE NOTE?' : 'NOTE OPTIONS'}</Text>
            <Text style={styles.modalTitle}>{noteAction?.title}</Text>
            {confirmDelete ? (
              <>
                <Text style={styles.modalHint}>The note and its linked calendar entry will be removed.</Text>
                <Pressable onPress={() => {
                  if (noteAction) deleteNote(noteAction.id);
                  setNoteAction(null);
                  setConfirmDelete(false);
                }} style={styles.dangerAction}><Text style={styles.dangerText}>Delete note</Text></Pressable>
                <ActionButton label="Keep note" onPress={() => setConfirmDelete(false)} secondary />
              </>
            ) : (
              <>
                <ActionButton label="Edit note" onPress={() => { if (noteAction) openEditNote(noteAction); }} />
                <Pressable onPress={() => setConfirmDelete(true)} style={styles.dangerAction}><Text style={styles.dangerText}>Delete note</Text></Pressable>
                <ActionButton label="Close" onPress={() => setNoteAction(null)} secondary />
              </>
            )}
          </View>
        </View>
      </Modal>
    </Page>
  );
}

const baseStyles = StyleSheet.create({
  summaryCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: 17 },
  summaryCopy: { gap: 2 },
  summaryLabel: { color: palette.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  summaryValue: { color: palette.ink, fontSize: 26, fontWeight: '800' },
  summaryHint: { color: palette.muted, fontSize: 10 },
  searchBox: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 12, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.white, borderRadius: 11 },
  searchInput: { flex: 1, color: palette.ink, fontSize: 13, paddingVertical: 8 },
  clearSearch: { color: palette.muted, fontSize: 22, paddingHorizontal: 3 },
  noteCount: { color: palette.muted, fontSize: 11 },
  noteGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 11 },
  noteCard: { flexGrow: 1, flexBasis: 285, maxWidth: '100%', minHeight: 166, padding: 15, gap: 11 },
  noteTop: { flexDirection: 'row', gap: 6, flex: 1 },
  noteMain: { flex: 1, gap: 7 },
  noteTitle: { color: palette.ink, fontSize: 15, fontWeight: '800' },
  noteBody: { color: palette.muted, fontSize: 12, lineHeight: 18 },
  noteActions: { flexDirection: 'row', alignItems: 'flex-start' },
  iconButton: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  noteFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 7, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#EDF1ED' },
  updatedText: { color: palette.muted, fontSize: 9 },
  scheduleBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 5, paddingHorizontal: 7, borderRadius: 8, backgroundColor: palette.paleGreen },
  scheduleBadgeText: { color: palette.green, fontSize: 9, fontWeight: '700' },
  linkScheduleButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 6 },
  linkScheduleText: { color: palette.green, fontSize: 10, fontWeight: '700' },
  eyebrow: { color: palette.green, fontSize: 9, fontWeight: '800', letterSpacing: 1.1 },
  modalTitle: { color: palette.ink, fontSize: 19, fontWeight: '800', marginTop: 4 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(27, 40, 35, .45)', justifyContent: 'center', alignItems: 'center', padding: 18 },
  actionCard: { width: '100%', maxWidth: 370, backgroundColor: palette.white, borderRadius: 20, padding: 21, gap: 12 },
  modalHint: { color: palette.muted, fontSize: 12, lineHeight: 18 },
  dangerAction: { minHeight: 42, borderRadius: 10, backgroundColor: '#FBECEB', alignItems: 'center', justifyContent: 'center' },
  dangerText: { color: palette.red, fontSize: 12, fontWeight: '700' },
});
