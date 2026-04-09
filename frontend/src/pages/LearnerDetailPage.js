import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getLearner, getGrades, getAttendanceStatistics, generateTranscript, getSessions } from '../utils/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { FileText } from 'lucide-react';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

const LearnerDetailPage = () => {
  const { id } = useParams();
  const { t } = useTranslation();
  const [learner, setLearner] = useState(null);
  const [grades, setGrades] = useState([]);
  const [stats, setStats] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchGradesAndStats = useCallback(async (sessionId) => {
    try {
      const [gradesRes, statsRes] = await Promise.all([
        getGrades(id, sessionId),
        getAttendanceStatistics(id, sessionId)
      ]);
      setGrades(gradesRes.data);
      setStats(statsRes.data);
    } catch (error) {
      // Error handled silently
    }
  }, [id]);

  const fetchData = useCallback(async () => {
    try {
      const [learnerRes, sessionsRes] = await Promise.all([
        getLearner(id),
        getSessions()
      ]);
      setLearner(learnerRes.data);
      setSessions(sessionsRes.data);
      if (learnerRes.data.session_id) {
        setSelectedSession(learnerRes.data.session_id);
        await fetchGradesAndStats(learnerRes.data.session_id);
      }
    } catch (error) {
      toast.error('Failed to fetch learner data');
    } finally {
      setLoading(false);
    }
  }, [id, fetchGradesAndStats]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSessionChange = useCallback((sessionId) => {
    setSelectedSession(sessionId);
    fetchGradesAndStats(sessionId);
  }, [fetchGradesAndStats]);

  const handleGenerateTranscript = async () => {
    if (!selectedSession) {
      toast.error('Please select a session');
      return;
    }
    try {
      const response = await generateTranscript(id, selectedSession);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `transcript_${learner.student_id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Transcript generated successfully');
    } catch (error) {
      toast.error('Failed to generate transcript');
    }
  };

  const calculateOverallGPA = useCallback(() => {
    if (grades.length === 0) return 0;
    return grades.reduce((sum, g) => sum + g.average, 0) / grades.length;
  }, [grades]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!learner) {
    return <div>Learner not found</div>;
  }

  const overallGPA = calculateOverallGPA();

  return (
    <div data-testid="learner-detail-page">
      <div className="mb-8">
        <h1 className="text-4xl tracking-tighter sm:text-5xl font-semibold text-[#09090B] mb-2">
          {learner.first_name} {learner.last_name}
        </h1>
        <p className="text-lg text-[#71717A]">{t('student_id')}: {learner.student_id}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <Card className="border-[#E4E4E7]">
          <CardHeader>
            <CardTitle className="text-lg tracking-tight font-medium">
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              <span className="text-[#71717A]">Email:</span>
              <span className="ml-2 font-medium">{learner.email}</span>
            </div>
            <div>
              <span className="text-[#71717A]">Phone:</span>
              <span className="ml-2 font-medium">{learner.phone}</span>
            </div>
            <div>
              <span className="text-[#71717A]">Date of Birth:</span>
              <span className="ml-2 font-medium">{learner.date_of_birth}</span>
            </div>
            <div>
              <span className="text-[#71717A]">Address:</span>
              <span className="ml-2 font-medium">{learner.address}</span>
            </div>
            <div>
              <span className="text-[#71717A]">Status:</span>
              <Badge className="ml-2">{t(learner.status)}</Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="border-[#E4E4E7]">
          <CardHeader>
            <CardTitle className="text-lg tracking-tight font-medium">
              Academic Performance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              <span className="text-[#71717A]">Overall GPA:</span>
              <span className="ml-2 font-bold text-[#002FA7] text-lg">
                {overallGPA.toFixed(2)}/20
              </span>
            </div>
            <div>
              <span className="text-[#71717A]">Modules Completed:</span>
              <span className="ml-2 font-medium">{grades.length}</span>
            </div>
            <div>
              <span className="text-[#71717A]">Modules Passed:</span>
              <span className="ml-2 font-medium text-[#2A9D8F]">
                {grades.filter((g) => g.passed).length}
              </span>
            </div>
            <div>
              <span className="text-[#71717A]">Modules Failed:</span>
              <span className="ml-2 font-medium text-[#E63946]">
                {grades.filter((g) => !g.passed).length}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-[#E4E4E7]">
          <CardHeader>
            <CardTitle className="text-lg tracking-tight font-medium">
              Attendance Statistics
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {stats ? (
              <>
                <div>
                  <span className="text-[#71717A]">Attendance Rate:</span>
                  <span className="ml-2 font-bold text-[#002FA7] text-lg">
                    {stats.attendance_rate}%
                  </span>
                </div>
                <div>
                  <span className="text-[#71717A]">Total Sessions:</span>
                  <span className="ml-2 font-medium">{stats.total}</span>
                </div>
                <div>
                  <span className="text-[#71717A]">Present:</span>
                  <span className="ml-2 font-medium text-[#2A9D8F]">{stats.present}</span>
                </div>
                <div>
                  <span className="text-[#71717A]">Absent:</span>
                  <span className="ml-2 font-medium text-[#E63946]">{stats.absent}</span>
                </div>
              </>
            ) : (
              <p className="text-[#71717A]">No attendance data</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <Select value={selectedSession} onValueChange={handleSessionChange}>
            <SelectTrigger data-testid="session-select">
              <SelectValue placeholder="Select session" />
            </SelectTrigger>
            <SelectContent>
              {sessions.map((session) => (
                <SelectItem key={session._id} value={session._id}>
                  {session.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          onClick={handleGenerateTranscript}
          className="bg-[#002FA7] hover:bg-[#002480] rounded-sm"
          data-testid="generate-transcript-btn"
        >
          <FileText className="w-4 h-4 mr-2" />
          Generate Transcript
        </Button>
      </div>

      <Card className="border-[#E4E4E7]">
        <CardHeader>
          <CardTitle className="text-lg tracking-tight font-medium">Grades</CardTitle>
        </CardHeader>
        <CardContent>
          {grades.length > 0 ? (
            <div className="space-y-3">
              {grades.map((grade) => (
                <div
                  key={`${grade.module_id}-${grade.session_id}`}
                  className="flex items-center justify-between p-4 border border-[#E4E4E7] rounded-sm"
                  data-testid={`grade-item-${grade.module_id}`}
                >
                  <div className="flex-1">
                    <p className="font-medium text-[#09090B]">Module {grade.module_id}</p>
                    <p className="text-sm text-[#71717A]">ID: {grade.module_id}</p>
                  </div>
                  <div className="flex gap-4 text-sm">
                    <div>
                      <span className="text-[#71717A]">CA:</span>
                      <span className="ml-2 font-medium">{grade.continuous_assessment}</span>
                    </div>
                    <div>
                      <span className="text-[#71717A]">Exam:</span>
                      <span className="ml-2 font-medium">{grade.final_exam}</span>
                    </div>
                    <div>
                      <span className="text-[#71717A]">Avg:</span>
                      <span className="ml-2 font-bold text-[#002FA7]">{grade.average}</span>
                    </div>
                    <Badge className={grade.passed ? 'bg-[#2A9D8F]' : 'bg-[#E63946]'}>
                      {grade.passed ? t('passed') : t('failed')}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[#71717A]">No grades available</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default LearnerDetailPage;