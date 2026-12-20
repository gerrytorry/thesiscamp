export const state = {
  userId: null,
  data: null,
  page: 'beranda',
  student: '',
  status: '',
  busy: false
};
export const user = () => state.data?.profiles.find(p => p.id === state.userId);
export const admin = () => user()?.role === 'admin';
export const program = () => state.data?.programs[0];
export const activeTasks = () => state.data.tasks.filter(t => t.active).sort((a, b) => a.sort_order - b.sort_order);
export function assignments(enrollmentId) {
  const ids = new Set(activeTasks().map(t => t.id));
  return state.data.task_assignments.filter(a => ids.has(a.task_id) && (!enrollmentId || a.enrollment_id === enrollmentId));
}
export const nameOf = enrollmentId => {
  const e = state.data.enrollments.find(e => e.id === enrollmentId);
  return state.data.profiles.find(p => p.id === e?.student_id)?.display_name || 'Mahasiswa';
};
