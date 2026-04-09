import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { getModules, getPrograms, createModule } from '../utils/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';

const ModulesPage = () => {
  const { t } = useTranslation();
  const [modules, setModules] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    hours: '',
    program_id: '',
    description: ''
  });

  const fetchPrograms = useCallback(async () => {
    try {
      const { data } = await getPrograms();
      setPrograms(data);
    } catch (error) {
      toast.error('Failed to fetch programs');
    }
  }, []);

  const fetchModules = useCallback(async (programId = null) => {
    try {
      const { data } = await getModules(programId);
      setModules(data);
    } catch (error) {
      toast.error('Failed to fetch modules');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPrograms();
    fetchModules();
  }, [fetchPrograms, fetchModules]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await createModule({
        ...formData,
        hours: parseInt(formData.hours)
      });
      toast.success('Module created successfully');
      setDialogOpen(false);
      setFormData({ name: '', code: '', hours: '', program_id: '', description: '' });
      fetchModules(selectedProgram || null);
    } catch (error) {
      toast.error('Failed to create module');
    }
  };

  const handleProgramFilter = (programId) => {
    setSelectedProgram(programId);
    fetchModules(programId || null);
  };

  return (
    <div data-testid="modules-page">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl tracking-tighter sm:text-5xl font-semibold text-[#09090B]">
          {t('modules')}
        </h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              className="bg-[#002FA7] hover:bg-[#002480] rounded-sm"
              data-testid="add-module-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              {t('add')}
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="add-module-dialog">
            <DialogHeader>
              <DialogTitle>{t('add')} {t('module')}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Module {t('name')}</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  data-testid="module-name-input"
                />
              </div>
              <div>
                <Label htmlFor="code">Code</Label>
                <Input
                  id="code"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  required
                  data-testid="module-code-input"
                />
              </div>
              <div>
                <Label htmlFor="hours">Hours</Label>
                <Input
                  id="hours"
                  type="number"
                  value={formData.hours}
                  onChange={(e) => setFormData({ ...formData, hours: e.target.value })}
                  required
                  data-testid="module-hours-input"
                />
              </div>
              <div>
                <Label htmlFor="program">{t('program')}</Label>
                <Select
                  value={formData.program_id}
                  onValueChange={(value) => setFormData({ ...formData, program_id: value })}
                  required
                >
                  <SelectTrigger data-testid="module-program-select">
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
              <Button type="submit" className="w-full" data-testid="module-submit-btn">
                {t('save')}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mb-6">
        <Label htmlFor="filter">{t('filter_by_program')}</Label>
        <Select value={selectedProgram} onValueChange={handleProgramFilter}>
          <SelectTrigger className="w-64" data-testid="filter-program-select">
            <SelectValue placeholder="All programs" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All programs</SelectItem>
            {programs.map((program) => (
              <SelectItem key={program._id} value={program._id}>
                {program.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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
                <TableHead className="font-semibold">Code</TableHead>
                <TableHead className="font-semibold">Name</TableHead>
                <TableHead className="font-semibold">Hours</TableHead>
                <TableHead className="font-semibold">{t('program')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {modules.map((module) => {
                const program = programs.find((p) => p._id === module.program_id);
                return (
                  <TableRow key={module._id} data-testid={`module-row-${module._id}`}>
                    <TableCell className="font-medium">{module.code}</TableCell>
                    <TableCell>{module.name}</TableCell>
                    <TableCell>{module.hours}h</TableCell>
                    <TableCell>{program?.name || 'N/A'}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default ModulesPage;