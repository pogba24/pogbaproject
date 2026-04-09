import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { getLearners, getModules, getSessions, createAttendance } from '../utils/api';
import { Button } from '../components/ui/button';
import { Label } from '../components/ui/label';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Textarea } from '../components/ui/textarea';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';

const AttendancePage = () => {
  const { t } = useTranslation();
  const [learners, setLearners] = useState([]);
  const [modules, setModules] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    learner_id: '',
    module_id: '',
    session_id: '',
    date: new Date().toISOString().split('T')[0],
    status: 'present',
    justification: ''
  });

  const fetchData = useCallback(async () => {
    try {
      const [learnersRes, modulesRes, sessionsRes] = await Promise.all([
        getLearners(),
        getModules(),
        getSessions()
      ]);
      setLearners(learnersRes.data);
      setModules(modulesRes.data);
      setSessions(sessionsRes.data);
    } catch (error) {
      toast.error('Failed to fetch data');
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await createAttendance(formData);
      toast.success('Attendance recorded successfully');
      setDialogOpen(false);
      setFormData({
        learner_id: '',
        module_id: '',
        session_id: '',
        date: new Date().toISOString().split('T')[0],
        status: 'present',
        justification: ''
      });
    } catch (error) {
      toast.error('Failed to record attendance');
    }
  };

  return (
    <div data-testid="attendance-page">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl tracking-tighter sm:text-5xl font-semibold text-[#09090B]">
          {t('attendance')}
        </h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              className="bg-[#002FA7] hover:bg-[#002480] rounded-sm"
              data-testid="add-attendance-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              {t('add')}
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="add-attendance-dialog">
            <DialogHeader>
              <DialogTitle>Record Attendance</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="learner">{t('learner')}</Label>
                <Select
                  value={formData.learner_id}
                  onValueChange={(value) => setFormData({ ...formData, learner_id: value })}
                  required
                >
                  <SelectTrigger data-testid="attendance-learner-select">
                    <SelectValue placeholder="Select learner" />
                  </SelectTrigger>
                  <SelectContent>
                    {learners.map((learner) => (
                      <SelectItem key={learner._id} value={learner._id}>
                        {learner.student_id} - {learner.first_name} {learner.last_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="module">Module</Label>
                <Select
                  value={formData.module_id}
                  onValueChange={(value) => setFormData({ ...formData, module_id: value })}
                  required
                >
                  <SelectTrigger data-testid="attendance-module-select">
                    <SelectValue placeholder="Select module" />
                  </SelectTrigger>
                  <SelectContent>
                    {modules.map((module) => (
                      <SelectItem key={module._id} value={module._id}>
                        {module.code} - {module.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="session">{t('session')}</Label>
                <Select
                  value={formData.session_id}
                  onValueChange={(value) => setFormData({ ...formData, session_id: value })}
                  required
                >
                  <SelectTrigger data-testid="attendance-session-select">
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
              <div>
                <Label htmlFor="date">{t('date')}</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                  data-testid="attendance-date-input"
                />
              </div>
              <div>
                <Label htmlFor="status">{t('status')}</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value })}
                  required
                >
                  <SelectTrigger data-testid="attendance-status-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="present">{t('present')}</SelectItem>
                    <SelectItem value="absent">{t('absent')}</SelectItem>
                    <SelectItem value="late">{t('late')}</SelectItem>
                    <SelectItem value="justified">{t('justified')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {(formData.status === 'absent' || formData.status === 'justified') && (
                <div>
                  <Label htmlFor="justification">Justification</Label>
                  <Textarea
                    id="justification"
                    value={formData.justification}
                    onChange={(e) => setFormData({ ...formData, justification: e.target.value })}
                    data-testid="attendance-justification-input"
                  />
                </div>
              )}
              <Button type="submit" className="w-full" data-testid="attendance-submit-btn">
                {t('save')}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="text-center py-12">
        <p className="text-[#71717A]">
          Use the "Add" button to record daily attendance.
          <br />
          View individual learner attendance statistics from the Learners page.
        </p>
      </div>
    </div>
  );
};

export default AttendancePage;