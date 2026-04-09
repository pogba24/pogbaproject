import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { getLearners, getModules, getSessions, createGrade } from '../utils/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';

const GradesPage = () => {
  const { t } = useTranslation();
  const [learners, setLearners] = useState([]);
  const [modules, setModules] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    learner_id: '',
    module_id: '',
    session_id: '',
    continuous_assessment: '',
    final_exam: ''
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
      await createGrade({
        ...formData,
        continuous_assessment: parseFloat(formData.continuous_assessment),
        final_exam: parseFloat(formData.final_exam)
      });
      toast.success('Grade recorded successfully');
      setDialogOpen(false);
      setFormData({
        learner_id: '',
        module_id: '',
        session_id: '',
        continuous_assessment: '',
        final_exam: ''
      });
    } catch (error) {
      toast.error('Failed to record grade');
    }
  };

  return (
    <div data-testid="grades-page">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl tracking-tighter sm:text-5xl font-semibold text-[#09090B]">
          {t('grades')}
        </h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              className="bg-[#002FA7] hover:bg-[#002480] rounded-sm"
              data-testid="add-grade-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              {t('add')}
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="add-grade-dialog">
            <DialogHeader>
              <DialogTitle>Record Grade</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="learner">{t('learner')}</Label>
                <Select
                  value={formData.learner_id}
                  onValueChange={(value) => setFormData({ ...formData, learner_id: value })}
                  required
                >
                  <SelectTrigger data-testid="grade-learner-select">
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
                  <SelectTrigger data-testid="grade-module-select">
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
                  <SelectTrigger data-testid="grade-session-select">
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
                <Label htmlFor="ca">{t('continuous_assessment')} (out of 20)</Label>
                <Input
                  id="ca"
                  type="number"
                  step="0.1"
                  min="0"
                  max="20"
                  value={formData.continuous_assessment}
                  onChange={(e) => setFormData({ ...formData, continuous_assessment: e.target.value })}
                  required
                  data-testid="grade-ca-input"
                />
              </div>
              <div>
                <Label htmlFor="exam">{t('final_exam')} (out of 20)</Label>
                <Input
                  id="exam"
                  type="number"
                  step="0.1"
                  min="0"
                  max="20"
                  value={formData.final_exam}
                  onChange={(e) => setFormData({ ...formData, final_exam: e.target.value })}
                  required
                  data-testid="grade-exam-input"
                />
              </div>
              <div className="text-sm text-[#71717A] p-3 bg-[#F4F4F5] rounded-sm">
                <p><strong>Note:</strong> Average is calculated as: CA (40%) + Final (60%)</p>
                <p>Pass mark: 10/20</p>
              </div>
              <Button type="submit" className="w-full" data-testid="grade-submit-btn">
                {t('save')}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="text-center py-12">
        <p className="text-[#71717A]">
          Use the "Add" button to record grades for learners.
          <br />
          View individual learner grades from the Learners page.
        </p>
      </div>
    </div>
  );
};

export default GradesPage;