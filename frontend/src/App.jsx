import { useEffect, useMemo, useState } from 'react';
import {
  GraduationCap, LayoutDashboard, Users, Brain, ChartNoAxesCombined,
  BookOpen, Settings, Search, Bell, Target, Clock, Plus, Trash2,
  ArrowUpRight, CalendarDays, Download, RefreshCw, CheckCircle2,
  AlertCircle, TrendingUp, Activity
} from 'lucide-react';

import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, PieChart, Pie, Cell, BarChart, Bar
} from 'recharts';

import './App.css';

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000';
const COLORS = ['#16a085', '#efa83b', '#e96b76'];

const MODEL_FIELDS = [
  'attendance',
  'study_hours',
  'study_sessions',
  'skill_development_hours',
  'previous_sgpa'
];

const EMPTY_STUDENT = {
  name: '',
  regNo: '',
  attendance: '',
  studyHours: '',
  studySessions: '',
  skillDevelopmentHours: '',
  previousSgpa: '',
  currentCgpa: ''
};

const EMPTY_PREDICTION = {
  attendance: '',
  study_hours: '',
  study_sessions: '',
  skill_development_hours: '',
  previous_sgpa: ''
};

const NAV_ITEMS = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'Students', icon: Users },
  { name: 'AI Prediction', icon: Brain },
  { name: 'Analytics', icon: ChartNoAxesCombined },
  { name: 'Study Planner', icon: BookOpen },
  { name: 'Settings', icon: Settings }
];

const fieldStyle = { display: 'grid', gap: 7 };

function numericOrNull(value) {
  return value === null || value === undefined || value === ''
    ? null
    : Number(value);
}

// These categories are the project's derived CGPA thresholds.
function getLevel(cgpa) {
  if (cgpa === null || cgpa === undefined || Number.isNaN(Number(cgpa))) return 'Unrated';
  if (Number(cgpa) < 2.5) return 'Low';
  if (Number(cgpa) < 3.5) return 'Average';
  return 'High';
}

function getSuggestions(values) {
  const suggestions = [];

  if (values.attendance < 80) {
    suggestions.push({
      title: 'Improve attendance',
      detail: 'Aim for more regular class attendance and review lessons you missed.',
      action: 'Attendance'
    });
  }
  if (values.study_hours < 2) {
    suggestions.push({
      title: 'Build a daily study routine',
      detail: 'Start with short, focused study blocks and increase them gradually.',
      action: 'Study routine'
    });
  }
  if (values.study_sessions < 2) {
    suggestions.push({
      title: 'Use more focused study sessions',
      detail: 'Split study time into separate sessions with short breaks between them.',
      action: 'Study sessions'
    });
  }
  if (values.skill_development_hours < 1) {
    suggestions.push({
      title: 'Set aside time for skill development',
      detail: 'Reserve regular time for practical skills related to your course.',
      action: 'Skill development'
    });
  }
  if (values.previous_sgpa < 2.5) {
    suggestions.push({
      title: 'Strengthen foundational subjects',
      detail: 'Review core concepts, practise questions and ask for help when needed.',
      action: 'Previous SGPA'
    });
  }

  if (suggestions.length === 0) {
    suggestions.push({
      title: 'Maintain consistent progress',
      detail: 'Continue your current routine and review your academic progress regularly.',
      action: 'Consistency'
    });
    suggestions.push({
      title: 'Practise beyond classwork',
      detail: 'Use quizzes and practical exercises to check your understanding.',
      action: 'Practice'
    });
  }

  return suggestions;
}

function Field({
  label, name, value, onChange, type = 'number', min, max,
  step, placeholder, required = true
}) {
  return (
    <label style={fieldStyle}>
      {label}
      <input
        required={required}
        type={type}
        name={name}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
      />
    </label>
  );
}

function MetricCard({ label, value, note, icon: Icon }) {
  return (
    <div className="stat-card">
      <div className="stat-top">{label} <Icon /></div>
      <h2>{value}</h2>
      <p className="stat-note">{note}</p>
    </div>
  );
}

function App() {
  const [activePage, setActivePage] = useState('Dashboard');
  const [students, setStudents] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(EMPTY_STUDENT);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [backendError, setBackendError] = useState('');

  const [predictionForm, setPredictionForm] = useState(EMPTY_PREDICTION);
  const [prediction, setPrediction] = useState('');
  const [predictionValues, setPredictionValues] = useState(null);
  const [predictionLoading, setPredictionLoading] = useState(false);
  const [predictionError, setPredictionError] = useState('');

  const loadStudents = async () => {
    setLoadingStudents(true);
    try {
      const response = await fetch(`${API}/api/students`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load student records.');

      const formatted = data.map(student => ({
        ...student,
        regNo: student.reg_no,
        attendance: numericOrNull(student.attendance),
        studyHours: numericOrNull(student.study_hours),
        studySessions: numericOrNull(student.study_sessions),
        skillDevelopmentHours: numericOrNull(student.skill_development_hours),
        previousSgpa: numericOrNull(student.previous_sgpa),
        currentCgpa: numericOrNull(student.current_cgpa),
        level: getLevel(numericOrNull(student.current_cgpa))
      }));

      setStudents(formatted);
      setBackendError('');
    } catch (error) {
      console.error('Student loading error:', error);
      setBackendError(error.message || 'Cannot connect to the backend. Make sure Flask is running on port 5000.');
    } finally {
      setLoadingStudents(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const ratedStudents = students.filter(student => student.currentCgpa !== null);
  const averageCgpa = ratedStudents.length
    ? (ratedStudents.reduce((sum, student) => sum + student.currentCgpa, 0) / ratedStudents.length).toFixed(2)
    : '—';
  const avgAttendance = students.filter(student => student.attendance !== null).length
    ? (
      students.reduce((sum, student) => sum + (student.attendance ?? 0), 0) /
      students.filter(student => student.attendance !== null).length
    ).toFixed(1)
    : '—';

  const high = ratedStudents.filter(student => student.level === 'High').length;
  const avg = ratedStudents.filter(student => student.level === 'Average').length;
  const low = ratedStudents.filter(student => student.level === 'Low').length;

  const distribution = [
    { name: 'High', value: high },
    { name: 'Average', value: avg },
    { name: 'Low', value: low }
  ].filter(item => item.value > 0);

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return students;
    return students.filter(student =>
      String(student.name).toLowerCase().includes(term) ||
      String(student.regNo).toLowerCase().includes(term)
    );
  }, [students, search]);

  const handleStudentChange = event => {
    const { name, value } = event.target;
    setForm(previous => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async event => {
    event.preventDefault();

    const studentData = {
      name: form.name.trim(),
      reg_no: form.regNo.trim(),
      attendance: Number(form.attendance),
      study_hours: Number(form.studyHours),
      study_sessions: Number(form.studySessions),
      skill_development_hours: Number(form.skillDevelopmentHours),
      previous_sgpa: Number(form.previousSgpa),
      current_cgpa: form.currentCgpa === '' ? null : Number(form.currentCgpa)
    };

    try {
      const response = await fetch(`${API}/api/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentData)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save student.');

      await loadStudents();
      setForm(EMPTY_STUDENT);
      setShowForm(false);
      alert('Student saved successfully.');
    } catch (error) {
      alert(error.message || 'Backend connection failed.');
    }
  };

  const deleteStudent = async id => {
    if (!window.confirm('Delete this student record?')) return;

    try {
      const response = await fetch(`${API}/api/students/${id}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to delete student.');
      setStudents(previous => previous.filter(student => student.id !== id));
    } catch (error) {
      alert(error.message || 'Backend connection failed.');
    }
  };

  const handlePredictionChange = event => {
    const { name, value } = event.target;
    setPredictionForm(previous => ({ ...previous, [name]: value }));
    setPrediction('');
    setPredictionValues(null);
    setPredictionError('');
  };

  const handlePrediction = async event => {
    event.preventDefault();
    setPrediction('');
    setPredictionValues(null);
    setPredictionError('');
    setPredictionLoading(true);

    const values = Object.fromEntries(
      MODEL_FIELDS.map(field => [field, Number(predictionForm[field])])
    );

    try {
      const response = await fetch(`${API}/api/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Prediction failed.');
      if (!['High', 'Average', 'Low'].includes(result.prediction)) {
        throw new Error('The backend returned an unexpected prediction value.');
      }

      setPrediction(result.prediction);
      setPredictionValues(values);
    } catch (error) {
      console.error('Prediction error:', error);
      setPredictionError(error.message || 'Unable to connect to the AI backend.');
    } finally {
      setPredictionLoading(false);
    }
  };

  const exportStudents = () => {
    if (!students.length) {
      alert('There are no student records to export.');
      return;
    }

    const headers = [
      'Name', 'Register Number', 'Attendance', 'Study Hours',
      'Study Sessions', 'Skill Development Hours', 'Previous SGPA',
      'Current CGPA', 'CGPA-based Category'
    ];
    const rows = students.map(student => [
      student.name, student.regNo, student.attendance, student.studyHours,
      student.studySessions, student.skillDevelopmentHours,
      student.previousSgpa, student.currentCgpa, student.level
    ]);
    const csv = [headers, ...rows]
      .map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(','))
      .join('\n');

    const file = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'campusmind-student-records.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const suggestions = predictionValues ? getSuggestions(predictionValues) : [];
  const plannerValues = predictionValues || {
    attendance: 80,
    study_hours: 2,
    study_sessions: 2,
    skill_development_hours: 1,
    previous_sgpa: 2.5
  };

  const plannerTasks = [
    {
      time: 'Morning',
      title: 'Review yesterday’s class notes',
      detail: 'Spend 20–30 minutes revising key concepts and writing short summaries.'
    },
    {
      time: 'Afternoon',
      title: 'Complete focused study sessions',
      detail: plannerValues.study_sessions < 2
        ? 'Try splitting your study time into at least two focused sessions.'
        : 'Use separate sessions for concept learning and practice questions.'
    },
    {
      time: 'Evening',
      title: 'Build practical skills and recap',
      detail: plannerValues.skill_development_hours < 1
        ? 'Set aside a little time for course-related practical skill development.'
        : 'Continue your practical skill work and recap the day’s learning.'
    }
  ];

  const predictionColor = prediction === 'High'
    ? '#16a085'
    : prediction === 'Average' ? '#d18b22' : '#e05b68';

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><GraduationCap size={25} /></div>
          <div>
            <h2>CampusMind <span>AI</span></h2>
            <small>SMART LEARNING PLATFORM</small>
          </div>
        </div>

        <p className="menu-label">MENU</p>
        <nav>
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.name}
                className={`nav-item ${activePage === item.name ? 'active' : ''}`}
                onClick={() => setActivePage(item.name)}
              >
                <Icon size={19} />
                {item.name}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="ai-card">
            <Brain size={24} />
            <h3>AI Learning Assistant</h3>
            <p>Understand student performance and identify areas for improvement.</p>
          </div>
          <div className="profile">
            <div className="avatar">A</div>
            <div><strong>Admin</strong><small>CampusMind AI</small></div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="welcome">WELCOME BACK</p>
            <h1>{activePage}</h1>
            <p className="subtitle">
              {activePage === 'Dashboard'
                ? 'Here is your academic performance overview.'
                : `Manage and explore ${activePage.toLowerCase()}.`}
            </p>
          </div>

          <div className="top-actions">
            <div className="search-box">
              <Search size={17} />
              <input
                placeholder="Search students..."
                value={search}
                onChange={event => setSearch(event.target.value)}
              />
            </div>
            <button className="icon-button" title="Notifications" type="button">
              <Bell size={18} />
            </button>
            <div className="top-avatar">A</div>
          </div>
        </header>

        {backendError && (
          <div style={noticeStyle.error}>
            <AlertCircle size={18} /> {backendError}
            <button className="add-student-btn" onClick={loadStudents} type="button">
              <RefreshCw size={15} /> Retry
            </button>
          </div>
        )}

        {activePage === 'Dashboard' && (
          <>
            <section className="stats-grid">
              <MetricCard label="Total Students" value={students.length} note="Registered student records" icon={Users} />
              <MetricCard label="Average CGPA" value={averageCgpa} note="Only records with a current CGPA" icon={Target} />
              <MetricCard label="Attendance" value={avgAttendance === '—' ? '—' : `${avgAttendance}%`} note="Average recorded attendance" icon={Clock} />
              <MetricCard label="Rated Students" value={ratedStudents.length} note="Records with current CGPA entered" icon={Brain} />
            </section>

            <section className="charts-grid">
              <div className="panel">
                <div className="panel-heading">
                  <div><h3>Academic Performance</h3><p>Recorded current CGPA by student</p></div>
                  <span className="chart-tag">LIVE DATA</span>
                </div>
                <div className="chart-area">
                  {ratedStudents.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={ratedStudents}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis domain={[0, 4]} />
                        <Tooltip />
                        <Line type="monotone" dataKey="currentCgpa" name="Current CGPA" stroke="#8065ed" strokeWidth={3} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : <p className="empty-chart">Enter a current CGPA when adding a student to view this chart.</p>}
                </div>
              </div>

              <div className="panel">
                <div className="panel-heading">
                  <div><h3>Student Distribution</h3><p>Categories based on derived CGPA thresholds</p></div>
                </div>
                <div className="donut-area">
                  {ratedStudents.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={distribution} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={4}>
                          {distribution.map(entry => (
                            <Cell key={entry.name} fill={COLORS[['High', 'Average', 'Low'].indexOf(entry.name)]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : <p className="empty-chart">No current CGPA values recorded yet.</p>}
                </div>
                <div className="legend">
                  <span>🟢 High: {high}</span>
                  <span>🟠 Average: {avg}</span>
                  <span>🔴 Low: {low}</span>
                </div>
              </div>
            </section>

            <section className="bottom-grid">
              <div className="panel">
                <div className="panel-heading">
                  <div><h3>Attendance Overview</h3><p>Recorded attendance by student</p></div>
                </div>
                <div className="subject-chart">
                  {students.some(student => student.attendance !== null) ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={students.filter(student => student.attendance !== null)}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis domain={[0, 100]} />
                        <Tooltip />
                        <Bar dataKey="attendance" name="Attendance (%)" fill="#8178e9" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <p className="empty-chart">Add student records to view attendance data.</p>}
                </div>
              </div>

              <div className="panel recommendation-panel">
                <div className="panel-heading">
                  <div><h3>Learning Recommendations</h3><p>General actions for better study habits</p></div>
                  <Brain color="#a995ff" />
                </div>
                <div className="suggestion">
                  <div className="suggestion-icon"><BookOpen /></div>
                  <div><strong>Consistent Study</strong><p>Follow a realistic daily study routine.</p></div>
                  <ArrowUpRight />
                </div>
                <div className="suggestion">
                  <div className="suggestion-icon"><Clock /></div>
                  <div><strong>Attendance Tracking</strong><p>Review attendance regularly and catch up on missed lessons.</p></div>
                  <ArrowUpRight />
                </div>
                <p className="demo-note">Prediction-based recommendations appear after an AI prediction.</p>
              </div>
            </section>
          </>
        )}

        {activePage === 'Students' && (
          <section className="panel students-panel">
            <div className="panel-heading">
              <div><h3>Student Management</h3><p>Add, view, search and manage academic records.</p></div>
              <button className="add-student-btn" onClick={() => setShowForm(value => !value)} type="button">
                <Plus size={17} /> {showForm ? 'Close Form' : 'Add Student'}
              </button>
            </div>

            {showForm && (
              <form className="student-form" onSubmit={handleSubmit}>
                <h3>Enter Student Details</h3>
                <div className="form-grid">
                  <Field label="Student Name" name="name" type="text" value={form.name} onChange={handleStudentChange} placeholder="Enter full name" />
                  <Field label="Register Number" name="regNo" type="text" value={form.regNo} onChange={handleStudentChange} placeholder="Enter register number" />
                  <Field label="Attendance (%)" name="attendance" value={form.attendance} onChange={handleStudentChange} min="0" max="100" placeholder="Example: 90" />
                  <Field label="Study Hours / Day" name="studyHours" value={form.studyHours} onChange={handleStudentChange} min="0" max="13" step="1" placeholder="Example: 3" />
                  <Field label="Study Sessions / Day" name="studySessions" value={form.studySessions} onChange={handleStudentChange} min="0" max="7" step="1" placeholder="Example: 2" />
                  <Field label="Skill Development Hours / Day" name="skillDevelopmentHours" value={form.skillDevelopmentHours} onChange={handleStudentChange} min="0" max="12" step="1" placeholder="Example: 2" />
                  <Field label="Previous SGPA (out of 4)" name="previousSgpa" value={form.previousSgpa} onChange={handleStudentChange} min="0" max="4" step="0.01" placeholder="Example: 3.2" />
                  <Field label="Current CGPA (out of 4, optional)" name="currentCgpa" value={form.currentCgpa} onChange={handleStudentChange} min="0" max="4" step="0.01" placeholder="Optional: Example 3.4" required={false} />
                </div>
                <button className="add-student-btn" type="submit">Save Student</button>
              </form>
            )}

            <div className="student-table-wrap">
              <table className="student-table">
                <thead>
                  <tr>
                    <th>Name</th><th>Register No.</th><th>Attendance</th>
                    <th>Study Hours</th><th>Sessions</th><th>Skill Hrs</th>
                    <th>Previous SGPA</th><th>Current CGPA</th><th>Category</th><th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map(student => (
                    <tr key={student.id}>
                      <td>{student.name}</td>
                      <td>{student.regNo}</td>
                      <td>{student.attendance === null ? '—' : `${student.attendance}%`}</td>
                      <td>{student.studyHours === null ? '—' : `${student.studyHours} hrs`}</td>
                      <td>{student.studySessions ?? '—'}</td>
                      <td>{student.skillDevelopmentHours ?? '—'}</td>
                      <td>{student.previousSgpa ?? '—'}</td>
                      <td>{student.currentCgpa ?? '—'}</td>
                      <td>
                        {student.level === 'Unrated'
                          ? <span className="level-badge">Unrated</span>
                          : <span className={`level-badge ${student.level.toLowerCase()}`}>{student.level}</span>}
                      </td>
                      <td>
                        <button className="delete-btn" onClick={() => deleteStudent(student.id)} title="Delete student" type="button">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!filteredStudents.length && (
                    <tr><td colSpan="10" className="empty-table">
                      {loadingStudents ? 'Loading student records...' : 'No student records found. Click Add Student to begin.'}
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="demo-note">
              Older records are retained. Records created before the new dataset update may not contain the new study-session and CGPA fields.
            </p>
          </section>
        )}

        {activePage === 'AI Prediction' && (
          <section className="panel students-panel">
            <div className="panel-heading">
              <div>
                <h3>AI Student Performance Prediction</h3>
                <p>Enter the five academic inputs used by the updated Random Forest model.</p>
              </div>
              <Brain color="#a995ff" size={30} />
            </div>

            <form className="student-form" onSubmit={handlePrediction}>
              <h3>Student Academic Details</h3>
              <div className="form-grid">
                <Field label="Attendance (%)" name="attendance" value={predictionForm.attendance} onChange={handlePredictionChange} min="0" max="100" placeholder="Example: 90" />
                <Field label="Study Hours / Day" name="study_hours" value={predictionForm.study_hours} onChange={handlePredictionChange} min="0" max="13" step="1" placeholder="Example: 3" />
                <Field label="Study Sessions / Day" name="study_sessions" value={predictionForm.study_sessions} onChange={handlePredictionChange} min="0" max="7" step="1" placeholder="Example: 2" />
                <Field label="Skill Development Hours / Day" name="skill_development_hours" value={predictionForm.skill_development_hours} onChange={handlePredictionChange} min="0" max="12" step="1" placeholder="Example: 2" />
                <Field label="Previous SGPA (out of 4)" name="previous_sgpa" value={predictionForm.previous_sgpa} onChange={handlePredictionChange} min="0" max="4" step="0.01" placeholder="Example: 3.2" />
              </div>
              <button className="add-student-btn" type="submit" disabled={predictionLoading}>
                {predictionLoading ? 'Predicting...' : 'Predict Performance'}
              </button>
            </form>

            {predictionError && <div style={noticeStyle.error}><AlertCircle size={18} /> {predictionError}</div>}

            {prediction && predictionValues && (
              <div style={{ marginTop: 25 }}>
                <div style={{ ...noticeStyle.result, borderTop: `5px solid ${predictionColor}` }}>
                  <Brain size={30} color="#a995ff" />
                  <h3 style={{ margin: '10px 0' }}>AI Prediction Result</h3>
                  <h2 style={{ margin: '8px 0', color: predictionColor, fontSize: 32 }}>{prediction}</h2>
                  <p>Predicted category using the updated Random Forest model.</p>
                </div>

                <div className="panel" style={{ marginTop: 18 }}>
                  <div className="panel-heading">
                    <div>
                      <h3>Personalised Improvement Suggestions</h3>
                      <p>Rule-based suggestions based on the entered academic details</p>
                    </div>
                    <TrendingUp color="#a995ff" />
                  </div>
                  {suggestions.map((item, index) => (
                    <div className="suggestion" key={`${item.action}-${index}`}>
                      <div className="suggestion-icon"><CheckCircle2 /></div>
                      <div><strong>{item.title}</strong><p>{item.detail}</p></div>
                      <ArrowUpRight />
                    </div>
                  ))}
                  <p className="demo-note">
                    These suggestions use rule-based checks and are separate from the Random Forest prediction.
                  </p>
                </div>
              </div>
            )}

            <p className="demo-note">
              Performance labels are derived from current CGPA using project thresholds: Low below 2.5, Average from 2.5 to below 3.5, and High from 3.5 to 4.0. Predictions are estimates, not guaranteed academic outcomes.
            </p>
          </section>
        )}

        {activePage === 'Analytics' && (
          <>
            <section className="stats-grid">
              <MetricCard label="High Category" value={high} note="Based on recorded current CGPA" icon={TrendingUp} />
              <MetricCard label="Average Category" value={avg} note="Based on recorded current CGPA" icon={Target} />
              <MetricCard label="Low Category" value={low} note="Based on recorded current CGPA" icon={AlertCircle} />
              <MetricCard label="Students Tracked" value={students.length} note="Records stored in SQLite" icon={Users} />
            </section>
            <section className="charts-grid">
              <div className="panel">
                <div className="panel-heading">
                  <div><h3>CGPA Comparison</h3><p>Recorded current CGPA by student</p></div>
                </div>
                <div className="chart-area">
                  {ratedStudents.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={ratedStudents}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis domain={[0, 4]} />
                        <Tooltip />
                        <Bar dataKey="currentCgpa" name="Current CGPA" fill="#8178e9" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <p className="empty-chart">No current CGPA records available.</p>}
                </div>
              </div>
              <div className="panel">
                <div className="panel-heading">
                  <div><h3>Attendance Overview</h3><p>Attendance percentage by student</p></div>
                </div>
                <div className="subject-chart">
                  {students.some(student => student.attendance !== null) ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={students.filter(student => student.attendance !== null)}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis domain={[0, 100]} />
                        <Tooltip />
                        <Bar dataKey="attendance" name="Attendance (%)" fill="#efa83b" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <p className="empty-chart">No attendance data yet.</p>}
                </div>
              </div>
            </section>
            <div className="panel" style={{ marginTop: 20 }}>
              <div className="panel-heading">
                <div><h3>Export Academic Records</h3><p>Download the current student table as a CSV file.</p></div>
                <button className="add-student-btn" onClick={exportStudents} type="button"><Download size={16} /> Export CSV</button>
              </div>
              <p className="demo-note">Analytics categories are derived from recorded CGPA using the project's proposed thresholds.</p>
            </div>
          </>
        )}

        {activePage === 'Study Planner' && (
          <section className="panel students-panel">
            <div className="panel-heading">
              <div><h3>Daily Study Planner</h3><p>A simple study routine with focused tasks.</p></div>
              <CalendarDays color="#a995ff" size={30} />
            </div>
            <div className="stats-grid">
              <MetricCard label="Daily Study Target" value={`${Math.max(1, Math.ceil(plannerValues.study_hours + 1))} hrs`} note="Suggested planning target" icon={Clock} />
              <MetricCard label="Focus Areas" value={suggestions.length || 2} note="Areas to review" icon={Target} />
            </div>
            <div className="panel" style={{ marginTop: 20 }}>
              {plannerTasks.map((task, index) => (
                <div className="suggestion" key={task.time}>
                  <div className="suggestion-icon"><BookOpen /></div>
                  <div>
                    <strong>{task.time}: {task.title}</strong>
                    <p>{task.detail}</p>
                  </div>
                  <span style={{ color: '#a995ff', fontWeight: 700 }}>{index + 1}</span>
                </div>
              ))}
            </div>
            <p className="demo-note">This planner provides a suggested routine. It does not automatically track completed study sessions.</p>
            {!predictionValues && <p className="demo-note">Run an AI prediction to base the planner suggestions on entered academic details.</p>}
          </section>
        )}

        {activePage === 'Settings' && (
          <section className="panel students-panel">
            <div className="panel-heading">
              <div><h3>Project Settings & Information</h3><p>CampusMind AI application details.</p></div>
              <Settings color="#a995ff" size={28} />
            </div>
            <div className="suggestion">
              <div className="suggestion-icon"><GraduationCap /></div>
              <div><strong>Application</strong><p>CampusMind AI – Student Academic Intelligence Platform</p></div>
            </div>
            <div className="suggestion">
              <div className="suggestion-icon"><Brain /></div>
              <div><strong>Prediction Model</strong><p>Random Forest classification with 100 trees and five academic input features.</p></div>
            </div>
            <div className="suggestion">
              <div className="suggestion-icon"><Activity /></div>
              <div><strong>Training Dataset</strong><p>1,193 records from a published student academic survey dataset. Performance categories are derived from CGPA thresholds.</p></div>
            </div>
            <div className="suggestion">
              <div className="suggestion-icon"><Users /></div>
              <div><strong>Database</strong><p>SQLite database connected through the Flask backend. Existing student records are retained.</p></div>
            </div>
            <div className="suggestion">
              <div className="suggestion-icon"><CheckCircle2 /></div>
              <div><strong>Backend API</strong><p>{API}</p></div>
            </div>
            <p className="demo-note">The model is a prototype trained on a dataset from a specific student population. Its results may not generalise to every institution.</p>
          </section>
        )}

        <footer className="footer">
          CampusMind AI · Student Academic Intelligence Platform
        </footer>
      </main>
    </div>
  );
}

const noticeStyle = {
  error: {
    display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
    margin: '0 0 18px', padding: 14, borderRadius: 10,
    background: '#fff0f0', color: '#b93838'
  },
  result: {
    padding: 24, borderRadius: 14, background: '#f4f2ff',
    textAlign: 'center'
  }
};

export default App;
