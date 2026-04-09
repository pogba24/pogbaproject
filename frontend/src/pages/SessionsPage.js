import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { getSessions, getAcademicYears, createSession, createAcademicYear, getPrograms } from '../utils/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';

const SessionsPage = () => {
  const { t } = useTranslation();
  const [sessions, setSessions] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [sessionDialogOpen, setSessionDialogOpen] = useState(false);
  const [yearDialogOpen, setYearDialogOpen] = useState(false);
  const [sessionFormData, setSessionFormData] = useState({
    name: '',
    academic_year_id: '',
    start_date: '',
    end_date: '',
    programs: []
  });
  const [yearFormData, setYearFormData] = useState({
    name: '',
    start_date: '',
    end_date: ''
  });

  const fetchData = useCallback(async () => {
    try {
      const [sessionsRes, yearsRes, programsRes] = await Promise.all([
        getSessions(),
        getAcademicYears(),
        getPrograms()
      ]);
      setSessions(sessionsRes.data);
      setAcademicYears(yearsRes.data);
      setPrograms(programsRes.data);
    } catch (error) {
      toast.error('Failed to fetch data');
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSessionSubmit = async (e) => {
    e.preventDefault();
    try {
      await createSession(sessionFormData);
      toast.success('Session created successfully');
      setSessionDialogOpen(false);
      setSessionFormData({
        name: '',
        academic_year_id: '',
        start_date: '',
        end_date: '',
        programs: []
      });
      fetchData();
    } catch (error) {
      toast.error('Failed to create session');
    }
  };

  const handleYearSubmit = async (e) => {
    e.preventDefault();
    try {
      await createAcademicYear(yearFormData);
      toast.success('Academic year created successfully');
      setYearDialogOpen(false);
      setYearFormData({ name: '', start_date: '', end_date: '' });
      fetchData();
    } catch (error) {
      toast.error('Failed to create academic year');
    }
  };

  return (
    <div data-testid="sessions-page">
      <h1 className="text-4xl tracking-tighter sm:text-5xl font-semibold text-[#09090B] mb-8">
        {t('sessions')} & Academic Years
      </h1>

      <Tabs defaultValue="sessions" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="sessions" data-testid="sessions-tab">{t('sessions')}</TabsTrigger>
          <TabsTrigger value="years" data-testid="years-tab">Academic Years</TabsTrigger>
        </TabsList>

        <TabsContent value="sessions">
          <div className="flex justify-end mb-6">
            <Dialog open={sessionDialogOpen} onOpenChange={setSessionDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  className="bg-[#002FA7] hover:bg-[#002480] rounded-sm"
                  data-testid="add-session-btn"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Session
                </Button>
              </DialogTrigger>
              <DialogContent data-testid="add-session-dialog">
                <DialogHeader>
                  <DialogTitle>Add Session</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSessionSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="name">{t('name')}</Label>
                    <Input
                      id="name"
                      value={sessionFormData.name}
                      onChange={(e) =>
                        setSessionFormData({ ...sessionFormData, name: e.target.value })
                      }
                      required
                      data-testid="session-name-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="year">Academic Year</Label>
                    <Select
                      value={sessionFormData.academic_year_id}
                      onValueChange={(value) =>
                        setSessionFormData({ ...sessionFormData, academic_year_id: value })
                      }
                      required
                    >
                      <SelectTrigger data-testid="session-year-select">
                        <SelectValue placeholder="Select academic year" />
                      </SelectTrigger>
                      <SelectContent>
                        {academicYears.map((year) => (
                          <SelectItem key={year._id} value={year._id}>
                            {year.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="start">Start Date</Label>
                    <Input
                      id="start"
                      type="date"
                      value={sessionFormData.start_date}
                      onChange={(e) =>
                        setSessionFormData({ ...sessionFormData, start_date: e.target.value })
                      }
                      required
                      data-testid="session-start-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="end">End Date</Label>
                    <Input
                      id="end"
                      type="date"
                      value={sessionFormData.end_date}
                      onChange={(e) =>
                        setSessionFormData({ ...sessionFormData, end_date: e.target.value })
                      }
                      required
                      data-testid="session-end-input"
                    />
                  </div>
                  <Button type="submit" className="w-full" data-testid="session-submit-btn">
                    {t('save')}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {sessions.map((session) => (
              <Card
                key={session._id}
                className="border-[#E4E4E7]"
                data-testid={`session-card-${session._id}`}
              >
                <CardHeader>
                  <CardTitle className="text-xl tracking-tight font-medium">
                    {session.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div>
                    <span className="text-[#71717A]">Start:</span>
                    <span className="ml-2 font-medium">{session.start_date}</span>
                  </div>
                  <div>
                    <span className="text-[#71717A]">End:</span>
                    <span className="ml-2 font-medium">{session.end_date}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="years">
          <div className="flex justify-end mb-6">
            <Dialog open={yearDialogOpen} onOpenChange={setYearDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  className="bg-[#002FA7] hover:bg-[#002480] rounded-sm"
                  data-testid="add-year-btn"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Academic Year
                </Button>
              </DialogTrigger>
              <DialogContent data-testid="add-year-dialog">
                <DialogHeader>
                  <DialogTitle>Add Academic Year</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleYearSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="year_name">{t('name')}</Label>
                    <Input
                      id="year_name"
                      value={yearFormData.name}
                      onChange={(e) => setYearFormData({ ...yearFormData, name: e.target.value })}
                      placeholder="e.g., 2024-2025"
                      required
                      data-testid="year-name-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="year_start">Start Date</Label>
                    <Input
                      id="year_start"
                      type="date"
                      value={yearFormData.start_date}
                      onChange={(e) =>
                        setYearFormData({ ...yearFormData, start_date: e.target.value })
                      }
                      required
                      data-testid="year-start-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="year_end">End Date</Label>
                    <Input
                      id="year_end"
                      type="date"
                      value={yearFormData.end_date}
                      onChange={(e) =>
                        setYearFormData({ ...yearFormData, end_date: e.target.value })
                      }
                      required
                      data-testid="year-end-input"
                    />
                  </div>
                  <Button type="submit" className="w-full" data-testid="year-submit-btn">
                    {t('save')}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {academicYears.map((year) => (
              <Card
                key={year._id}
                className="border-[#E4E4E7]"
                data-testid={`year-card-${year._id}`}
              >
                <CardHeader>
                  <CardTitle className="text-xl tracking-tight font-medium">
                    {year.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div>
                    <span className="text-[#71717A]">Start:</span>
                    <span className="ml-2 font-medium">{year.start_date}</span>
                  </div>
                  <div>
                    <span className="text-[#71717A]">End:</span>
                    <span className="ml-2 font-medium">{year.end_date}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SessionsPage;