import { Link } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DashboardSection, useAppData } from '@/components/app-data';
import { AppLoading, AppStorageError, Card, EmptyState, formatMoney, Page, PageHeader, palette, ProgressBar, SectionTitle, useThemedStyles } from '@/components/app-ui';
import { RichNoteBody } from '@/components/rich-note-body';

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatTime(time: string) {
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function DashboardScreen() {
  const {
    goals,
    schedule,
    taskGroups,
    notes,
    dashboardLayout,
    dashboardOrder,
    hiddenDashboardSections,
    toggleScheduleItem,
    ready,
    storageError,
    retryStorage,
  } = useAppData();
  const styles = useThemedStyles(baseStyles);

  const totalSaved = goals.reduce((sum, goal) => sum + goal.saved, 0);
  const pinnedGoal = goals.find((goal) => goal.pinned) ?? goals[0];
  const todayKey = dateKey(new Date());
  const todaysSchedule = schedule
    .filter((item) => item.date === todayKey)
    .sort((a, b) => a.time.localeCompare(b.time));
  const allTasks = taskGroups.flatMap((group) => group.tasks);
  const openTasks = allTasks.filter((task) => !task.completed).length;
  const todayTasks = todaysSchedule.filter((item) => item.type === 'task' && !item.done).length;
  const recentNotes = [...notes].sort((left, right) => right.updatedAt - left.updatedAt).slice(0, 2);
  const compact = dashboardLayout === 'compact';
  const sections: Record<DashboardSection, ReactNode> = {
    stats: (
      <View style={styles.statsRow}>
        <Card style={[styles.statCard, compact && styles.compactStatCard]}>
          <Text style={styles.statLabel}>TOTAL SAVED</Text>
          <Text style={styles.statValue}>{formatMoney(totalSaved)}</Text>
          {!compact ? <Text style={styles.statFoot}>{goals.length} active fund{goals.length === 1 ? '' : 's'}</Text> : null}
        </Card>
        <Card style={[styles.statCard, compact && styles.compactStatCard]}>
          <Text style={styles.statLabel}>ON YOUR CALENDAR</Text>
          <Text style={styles.statValue}>{todaysSchedule.filter((item) => !item.done).length}</Text>
          {!compact ? <Text style={styles.statFoot}>things to do today</Text> : null}
        </Card>
        <Card style={[styles.statCard, compact && styles.compactStatCard]}>
          <Text style={styles.statLabel}>TASKS TO DO TODAY</Text>
          <Text style={styles.statValue}>{todayTasks}</Text>
          {!compact ? <Text style={styles.statFoot}>{openTasks} open across all lists</Text> : null}
        </Card>
      </View>
    ),
    pinnedFund: (
      <Card style={[styles.featureCard, compact && styles.compactCard]}>
        <SectionTitle
          title="Your pinned fund"
          action={<Link href="/money-tracking" asChild><Pressable><Text style={styles.inlineLink}>All funds ↗</Text></Pressable></Link>} />
        {pinnedGoal ? (
          <>
            <View style={styles.goalLine}>
              <View style={[styles.goalDot, { backgroundColor: pinnedGoal.color }]} />
              <Text style={styles.goalName} numberOfLines={1}>{pinnedGoal.name}</Text>
              <Text style={styles.goalPercent}>{Math.min(100, Math.round((pinnedGoal.saved / pinnedGoal.target) * 100))}%</Text>
            </View>
            <ProgressBar value={(pinnedGoal.saved / pinnedGoal.target) * 100} color={pinnedGoal.color} />
            <View style={styles.moneyLine}>
              <Text style={styles.savedAmount}>{formatMoney(pinnedGoal.saved)} saved</Text>
              <Text style={styles.goalTarget}>of {formatMoney(pinnedGoal.target)}</Text>
            </View>
            {!compact && pinnedGoal.deadline ? <Text style={styles.deadline}>Target date · {new Date(`${pinnedGoal.deadline}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Text> : null}
          </>
        ) : (
          <EmptyState title="Start with a goal" body="Create a fund and watch your progress grow." />
        )}
        {!compact ? (
          <Link href="/money-tracking" asChild>
            <Pressable style={styles.softButton}><Text style={styles.softButtonText}>Add to savings　＋</Text></Pressable>
          </Link>
        ) : null}
      </Card>
    ),
    agenda: (
      <Card style={[styles.featureCard, compact && styles.compactCard]}>
        <SectionTitle
          title="Today’s plan"
          action={<Link href="/schedule" asChild><Pressable><Text style={styles.inlineLink}>Calendar ↗</Text></Pressable></Link>} />
        {todaysSchedule.length ? (
          <View style={styles.agenda}>
            {todaysSchedule.slice(0, compact ? 2 : 4).map((item) => (
              <Pressable key={item.id} style={styles.agendaItem} onPress={() => toggleScheduleItem(item.id)}>
                <View style={[styles.check, item.done && styles.checkDone]}>
                  {item.done ? <Text style={styles.checkmark}>✓</Text> : null}
                </View>
                <View style={styles.agendaText}>
                  <Text style={[styles.agendaTitle, item.done && styles.completed]} numberOfLines={compact ? 1 : 2}>{item.title}</Text>
                  <Text style={styles.agendaTime}>
                    {item.type === 'deadline' ? 'Fund deadline' : item.type === 'task' ? `Task · ${formatTime(item.time)}` : item.type === 'note' ? `Note · ${formatTime(item.time)}` : formatTime(item.time)}
                  </Text>
                </View>
                <View style={[styles.agendaDot, { backgroundColor: item.type === 'deadline' ? palette.orange : item.type === 'note' ? '#7886A6' : palette.green }]} />
              </Pressable>
            ))}
          </View>
        ) : (
          <EmptyState title="A clear day" body="Add a plan when you’re ready." />
        )}
        {!compact ? (
          <Link href="/schedule" asChild>
            <Pressable style={styles.softButton}><Text style={styles.softButtonText}>Plan something　＋</Text></Pressable>
          </Link>
        ) : null}
      </Card>
    ),
    funds: (
      <Card style={[styles.secondaryCard, compact && styles.compactCard]}>
        <SectionTitle title="Your funds" action={<Link href="/money-tracking" asChild><Pressable><Text style={styles.inlineLink}>View all ↗</Text></Pressable></Link>} />
        {goals.slice(0, compact ? 2 : 3).map((goal) => (
          <View key={goal.id} style={styles.miniGoal}>
            <View style={[styles.goalDot, { backgroundColor: goal.color }]} />
            <Text style={styles.miniGoalName} numberOfLines={1}>{goal.name}</Text>
            <Text style={styles.miniGoalValue}>{formatMoney(goal.saved)}</Text>
          </View>
        ))}
        {!goals.length ? <EmptyState title="No funds yet" body="Create your first savings goal." /> : null}
      </Card>
    ),
    tasks: (
      <Card style={[styles.secondaryCard, styles.taskCard, compact && styles.compactCard]}>
        <SectionTitle title="Task lists" action={<Link href="/tasks" asChild><Pressable><Text style={styles.inlineLink}>Open ↗</Text></Pressable></Link>} />
        <Text style={styles.taskSummary}>{openTasks} open · {allTasks.length - openTasks} done</Text>
        <ProgressBar value={allTasks.length ? ((allTasks.length - openTasks) / allTasks.length) * 100 : 0} />
        {!compact ? (
          <Link href="/tasks" asChild>
            <Pressable style={styles.softButton}><Text style={styles.softButtonText}>Plan your next step　＋</Text></Pressable>
          </Link>
        ) : null}
      </Card>
    ),
    notes: (
      <Card style={[styles.secondaryCard, styles.notesCard, compact && styles.compactCard]}>
        <SectionTitle title="Notes" action={<Link href="/notes" asChild><Pressable><Text style={styles.inlineLink}>Notebook ↗</Text></Pressable></Link>} />
        {recentNotes.slice(0, compact ? 1 : 2).length ? recentNotes.slice(0, compact ? 1 : 2).map((note) => (
          <Link key={note.id} href={{ pathname: '/note-editor', params: { noteId: note.id, returnTo: '/' } }} asChild>
            <Pressable style={styles.notePreview}>
              <Text style={styles.notePreviewTitle} numberOfLines={1}>{note.title}</Text>
              {!compact ? <RichNoteBody body={note.body || 'No details yet.'} style={styles.notePreviewBody} numberOfLines={2} /> : null}
            </Pressable>
          </Link>
        )) : <Text style={styles.notePreviewBody}>Keep a thought close at hand.</Text>}
        {!compact ? (
          <Link href="/notes" asChild>
            <Pressable style={styles.softButton}><Text style={styles.softButtonText}>Write a note　＋</Text></Pressable>
          </Link>
        ) : null}
      </Card>
    ),
  };

  if (storageError) return <AppStorageError message={storageError} onRetry={retryStorage} />;
  if (!ready) return <AppLoading />;

  return (
    <Page>
      <PageHeader
        eyebrow={new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).toUpperCase()}
        title="Today"
        subtitle="Your money, plans, tasks, and notes."
        action={
          <Link href="/settings" asChild>
            <Pressable accessibilityRole="button" accessibilityLabel="Open settings" style={styles.dashboardSettings}>
              <SymbolView name={{ ios: 'gearshape.fill', android: 'settings', web: 'settings' }} tintColor={palette.green} size={18} />
            </Pressable>
          </Link>
        } />

      <View style={styles.dashboardGrid}>
        {dashboardOrder.filter((section) => !hiddenDashboardSections.includes(section)).map((section) => (
          <View
            key={section}
            style={[
              styles.dashboardSection,
              section === 'stats' && styles.fullWidth,
              compact ? styles.compactSection : section === 'stats' ? undefined : section === 'pinnedFund' || section === 'agenda' ? styles.wideSection : styles.narrowSection,
            ]}>
            {sections[section]}
          </View>
        ))}
      </View>
    </Page>
  );
}

const baseStyles = StyleSheet.create({
  dashboardGrid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', gap: 14 },
  dashboardSection: { flexGrow: 1, minWidth: 0 },
  fullWidth: { flexBasis: '100%' },
  wideSection: { flexBasis: 330 },
  narrowSection: { flexBasis: 245 },
  compactSection: { flexBasis: 155 },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  statCard: { flexGrow: 1, flexBasis: 185, minHeight: 125, gap: 9, padding: 18 },
  compactStatCard: { minHeight: 88, gap: 5, padding: 11 },
  compactCard: { padding: 12, gap: 8 },
  statLabel: { color: palette.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  statValue: { color: palette.ink, fontSize: 25, fontWeight: '700' },
  statFoot: { color: palette.muted, fontSize: 12 },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  featureCard: { flexGrow: 1, flexBasis: 330, minWidth: 0 },
  inlineLink: { color: palette.green, fontSize: 12, fontWeight: '700' },
  goalLine: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 6 },
  goalDot: { width: 10, height: 10, borderRadius: 5 },
  goalName: { color: palette.ink, fontSize: 14, fontWeight: '700', flex: 1 },
  goalPercent: { color: palette.green, fontWeight: '800', fontSize: 14 },
  moneyLine: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -7 },
  savedAmount: { color: palette.ink, fontSize: 13, fontWeight: '700' },
  goalTarget: { color: palette.muted, fontSize: 12 },
  deadline: { color: palette.muted, fontSize: 12 },
  softButton: { backgroundColor: palette.paleGreen, minHeight: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  softButtonText: { color: palette.green, fontSize: 13, fontWeight: '700' },
  agenda: { gap: 2 },
  agendaItem: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 9 },
  check: { width: 19, height: 19, borderWidth: 1.5, borderColor: '#CED6D1', borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  checkDone: { backgroundColor: palette.green, borderColor: palette.green },
  checkmark: { color: palette.white, fontSize: 12, fontWeight: '800' },
  agendaText: { flex: 1, gap: 3 },
  agendaTitle: { color: palette.ink, fontSize: 13, fontWeight: '600' },
  completed: { color: palette.muted, textDecorationLine: 'line-through' },
  agendaTime: { color: palette.muted, fontSize: 11 },
  agendaDot: { width: 7, height: 7, borderRadius: 4 },
  dashboardSettings: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.paleGreen },
  bottomRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  secondaryCard: { flexGrow: 1, flexBasis: 260 },
  miniGoal: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  miniGoalName: { color: palette.ink, fontSize: 13, flex: 1 },
  miniGoalValue: { color: palette.muted, fontSize: 12, fontWeight: '600' },
  taskCard: { backgroundColor: '#E8F0EC', borderColor: '#DFE9E3' },
  taskSummary: { color: palette.muted, fontSize: 13, fontWeight: '600' },
  notesCard: { backgroundColor: '#F3F0E9', borderColor: '#EAE3D7' },
  notePreview: { gap: 3, paddingVertical: 5 },
  notePreviewTitle: { color: palette.ink, fontSize: 12, fontWeight: '700' },
  notePreviewBody: { color: palette.muted, fontSize: 11, lineHeight: 16 },
});
