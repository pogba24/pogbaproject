import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { getLearners, getPrograms, getSessions, createLearner } from '../utils/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import { Plus, Eye } from 'lucide-react';
import { toast } from 'sonner';

const LearnersPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [learners, setLearners] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    address: '',
    program_id: '',
    session_id: ''
  });

  const fetchData = useCallback(async () => {
    try {
      const [learnersRes, programsRes, sessionsRes] = await Promise.all([
        getLearners(),
        getPrograms(),
        getSessions()
      ]);
      setLearners(learnersRes.data);
      setPrograms(programsRes.data);
      setSessions(sessionsRes.data);
    } catch (error) {
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await createLearner(formData);
      toast.success('Learner created successfully');
      setDialogOpen(false);
      setFormData({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        date_of_birth: '',
        address: '',
        program_id: '',
        session_id: ''
      });
      fetchData();
    } catch (error) {
      toast.error('Failed to create learner');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-[#2A9D8F] text-white';
      case 'suspended':
        return 'bg-[#FFC107] text-[#09090B]';
      case 'dropped':
        return 'bg-[#E63946] text-white';
      default:
        return 'bg-[#71717A] text-white';
    }
  };

  return (
    <div data-testid="learners-page">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl tracking-tighter sm:text-5xl font-semibold text-[#09090B]">
          {t('learners')}
        </h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              className="bg-[#002FA7] hover:bg-[#002480] rounded-sm"
              data-testid="add-learner-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              {t('add')}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="add-learner-dialog">
            <DialogHeader>
              <DialogTitle>{t('add')} {t('learner')}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="first_name">{t('first_name')}</Label>
                  <Input
                    id="first_name"
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    required
                    data-testid="learner-firstname-input"
                  />
                </div>
                <div>
                  <Label htmlFor="last_name">{t('last_name')}</Label>
                  <Input
                    id="last_name"
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                    required
                    data-testid="learner-lastname-input"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="email">{t('email')}</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  data-testid="learner-email-input"
                />
              </div>
              <div>
                <Label htmlFor="phone">{t('phone')}</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                  data-testid="learner-phone-input"
                />
              </div>
              <div>
                <Label htmlFor="date_of_birth">{t('date_of_birth')}</Label>
                <Input
                  id="date_of_birth"
                  type="date"
                  value={formData.date_of_birth}
                  onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                  required
                  data-testid="learner-dob-input"
                />
              </div>
              <div>
                <Label htmlFor="address">{t('address')}</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  required
                  data-testid="learner-address-input"
                />
              </div>
              <div>
                <Label htmlFor="program">{t('program')}</Label>
                <Select
                  value={formData.program_id}
                  onValueChange={(value) => setFormData({ ...formData, program_id: value })}
                  required
                >
                  <SelectTrigger data-testid="learner-program-select">
                    <SelectValue placeholder="Select program" />
                  </SelectTrigger>
                  <SelectContent>
                    {programs.map((program) => (
                      <SelectItem key={program._id} value={program._id}>
                        {program.name}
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
                  <SelectTrigger data-testid="learner-session-select">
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
              <Button type="submit" className="w-full" data-testid="learner-submit-btn">
                {t('save')}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="bg-white border border-[#E4E4E7] rounded-sm">
          <Table>
            <TableHeader>
              <TableRow className="bg-white">
                <TableHead className="font-semibold">{t('student_id')}</TableHead>
                <TableHead className="font-semibold">{t('name')}</TableHead>
                <TableHead className="font-semibold">{t('email')}</TableHead>
                <TableHead className="font-semibold">{t('phone')}</TableHead>
                <TableHead className="font-semibold">{t('status')}</TableHead>
                <TableHead className="font-semibold">{t('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {learners.map((learner) => (
                <TableRow key={learner._id} data-testid={`learner-row-${learner._id}`}>
                  <TableCell className="font-medium">{learner.student_id}</TableCell>
                  <TableCell>{`${learner.first_name} ${learner.last_name}`}</TableCell>
                  <TableCell>{learner.email}</TableCell>
                  <TableCell>{learner.phone}</TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(learner.status)} data-testid={`learner-status-${learner._id}`}>
                      {t(learner.status)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate(`/learners/${learner._id}`)}
                      data-testid={`view-learner-btn-${learner._id}`}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default LearnersPage;