import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { getPrograms, createProgram } from '../utils/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';

const ProgramsPage = () => {
  const { t } = useTranslation();
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    duration_months: '',
    total_cost: ''
  });

  const fetchPrograms = useCallback(async () => {
    try {
      const { data } = await getPrograms();
      setPrograms(data);
    } catch (error) {
      toast.error('Failed to fetch programs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPrograms();
  }, [fetchPrograms]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await createProgram({
        ...formData,
        duration_months: parseInt(formData.duration_months),
        total_cost: parseFloat(formData.total_cost)
      });
      toast.success('Program created successfully');
      setDialogOpen(false);
      setFormData({ name: '', description: '', duration_months: '', total_cost: '' });
      fetchPrograms();
    } catch (error) {
      toast.error('Failed to create program');
    }
  };

  return (
    <div data-testid="programs-page">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl tracking-tighter sm:text-5xl font-semibold text-[#09090B]">
          {t('programs')}
        </h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              className="bg-[#002FA7] hover:bg-[#002480] rounded-sm"
              data-testid="add-program-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              {t('add')}
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="add-program-dialog">
            <DialogHeader>
              <DialogTitle>{t('add')} {t('program')}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">{t('name')}</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  data-testid="program-name-input"
                />
              </div>
              <div>
                <Label htmlFor="description">{t('description')}</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                  data-testid="program-description-input"
                />
              </div>
              <div>
                <Label htmlFor="duration">Duration (months)</Label>
                <Input
                  id="duration"
                  type="number"
                  value={formData.duration_months}
                  onChange={(e) => setFormData({ ...formData, duration_months: e.target.value })}
                  required
                  data-testid="program-duration-input"
                />
              </div>
              <div>
                <Label htmlFor="cost">Total Cost</Label>
                <Input
                  id="cost"
                  type="number"
                  step="0.01"
                  value={formData.total_cost}
                  onChange={(e) => setFormData({ ...formData, total_cost: e.target.value })}
                  required
                  data-testid="program-cost-input"
                />
              </div>
              <Button type="submit" className="w-full" data-testid="program-submit-btn">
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {programs.map((program) => (
            <Card
              key={program._id}
              className="border-[#E4E4E7] hover:shadow-md transition-shadow"
              data-testid={`program-card-${program._id}`}
            >
              <CardHeader>
                <CardTitle className="text-xl tracking-tight font-medium">
                  {program.name}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-[#71717A] mb-4">{program.description}</p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#71717A]">Duration:</span>
                    <span className="font-medium">{program.duration_months} months</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#71717A]">Cost:</span>
                    <span className="font-medium">${program.total_cost}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProgramsPage;