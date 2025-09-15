import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Calendar, User, Mail, Clock, MessageSquare, Users, Send, Loader2, Video, CheckCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Toast from '../ui/Toast';
import VideoRecorder from '../ui/VideoRecorder';
import { uploadVacationVideo } from '../../lib/storage';

// Validation schema
const vacationRequestSchema = z.object({
  full_name: z.string().min(1, 'Full name is required'),
  email: z.string().email('Please enter a valid email address'),
  status_while_away: z.enum(['OOO', 'WFH', 'Partial-Day', 'Sick', 'Parental-Leave', 'Other'], {
    required_error: 'Please select a status'
  }),
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().min(1, 'End date is required'),
  manager_email: z.string().min(1, 'Please select a manager'),
  comments: z.string().optional()
}).refine((data) => {
  const startDate = new Date(data.start_date);
  const endDate = new Date(data.end_date);
  return endDate >= startDate;
}, {
  message: "End date must be after or equal to start date",
  path: ["end_date"]
});

type VacationRequestForm = z.infer<typeof vacationRequestSchema>;

const MANAGERS = [
  { value: 'jh.kah@hybecorp.com', label: 'JH Kah' },
  { value: 'juan.arenas@hybecorp.com', label: 'Juan Arenas' },
  { value: 'jeremy.norkin@hybecorp.com', label: 'Jeremy Norkin' },
  { value: 'david.choi@hybecorp.com', label: 'David Choi' },
  { value: 'suhyun.kwon@hybecorp.com', label: 'Su Hyun Kwon' },
  { value: 'carmen.graterol@hybecorp.com', label: 'Carmen Graterol' },
  { value: 'fernando.grediaga@hybecorp.com', label: 'Fernando Grediaga' },
  { value: 'carla.lechuga@hybecorp.com', label: 'Carla Lechuga' },
  { value: 'santiago.duque@hybecorp.com', label: 'Santiago Duque' },
  { value: 'leticia.iglesias@hybecorp.com', label: 'Leticia Iglesias' },
  { value: 'paco.alfaro@hybecorp.com', label: 'Paco Alfaro' }
];

const STATUS_OPTIONS = [
  { value: 'OOO', label: 'Out of Office (Vacation)' },
  { value: 'Sick', label: 'Sick Day' },
  { value: 'Parental-Leave', label: 'Maternity / Paternity Leave' },
  { value: 'WFH', label: 'Work From Home' },
  { value: 'Partial-Day', label: 'Personal Day (Partial)' },
  { value: 'Other', label: 'Other' }
];

const VacationPTORequest: React.FC = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showVideoRecorder, setShowVideoRecorder] = useState(false);
  const [videoConfirmed, setVideoConfirmed] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error';
    isVisible: boolean;
  }>({
    message: '',
    type: 'success',
    isVisible: false
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch
  } = useForm<VacationRequestForm>({
    resolver: zodResolver(vacationRequestSchema)
  });

  const watchedValues = watch();

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type, isVisible: true });
  };

  const hideToast = () => {
    setToast(prev => ({ ...prev, isVisible: false }));
  };

  const handleVideoConfirmed = (videoUrl: string) => {
    setVideoUrl(videoUrl);
    setVideoConfirmed(true);
    showToast('Video confirmado correctamente ✅', 'success');
  };

  const formatDates = (start: string, end: string) => {
    if (!start || !end) return '';
    
    const startDate = new Date(start).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    
    const endDate = new Date(end).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    
    return `${startDate} al ${endDate}`;
  };

  const onSubmit = async (data: VacationRequestForm) => {
    // Check if video confirmation is required
    if (!videoConfirmed) {
      showToast('Por favor graba tu confirmación en video antes de enviar.', 'error');
      return;
    }

    setIsSubmitting(true);
    
    try {
      // Find the manager name based on the selected email
      const selectedManager = MANAGERS.find(manager => manager.value === data.manager_email);
      const managerName = selectedManager ? selectedManager.label : null;

      const { error } = await supabase
        .from('vacation_requests')
        .insert([{
          full_name: data.full_name,
          email: data.email,
          status_while_away: data.status_while_away,
          start_date: data.start_date,
          end_date: data.end_date,
          manager_email: data.manager_email,
          manager_name: managerName,
          comments: data.comments || null,
          ack_method: 'video',
          ack_status: 'received',
          ack_url: videoUrl,
          ack_recorded_at: new Date().toISOString()
        }]);

      if (error) {
        throw error;
      }

      showToast('Solicitud enviada. Te avisaremos por correo. 🎉', 'success');
      reset();
      setVideoConfirmed(false);
      setVideoUrl(null);
      
      // Send webhooks manually after successful database insert
      try {
        const webhookData = {
          full_name: data.full_name,
          email: data.email,
          status_while_away: data.status_while_away,
          start_date: data.start_date,
          end_date: data.end_date,
          manager_email: data.manager_email,
          manager_name: managerName,
          comments: data.comments || null,
          created_at: new Date().toISOString(),
          ack_method: 'video',
          ack_status: 'received',
          ack_url: videoUrl
        };

        // Send to both webhooks
        const webhook1 = fetch('https://runtyaxis.app.n8n.cloud/webhook-test/2d15c66b-a12b-48d9-8be4-1a4311606155', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(webhookData)
        });

        const webhook2 = fetch('https://runtyaxis.app.n8n.cloud/webhook/2d15c66b-a12b-48d9-8be4-1a4311606155', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(webhookData)
        });

        // Execute both webhooks in parallel
        await Promise.all([webhook1, webhook2]);
        
      } catch (webhookError) {
        // Don't fail the form submission if webhooks fail
        console.warn('Webhook notification failed:', webhookError);
      }
      
    } catch (error) {
      console.error('Error submitting vacation request:', error);
      showToast(
        error instanceof Error 
          ? `Error: ${error.message}` 
          : 'No pudimos enviar la solicitud. Intenta de nuevo.',
        'error'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const canRecordVideo = watchedValues.full_name && watchedValues.start_date && watchedValues.end_date;

  return (
    <>
      <motion.section
        id="vacation-pto-request"
        className="bg-white py-16 px-8"
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        viewport={{ once: true }}
        role="region"
        aria-labelledby="vacation-pto-title"
      >
        <div className="max-w-xl mx-auto">
          {/* Hero Banner */}
          <motion.div
            className="bg-gradient-to-r from-accent to-accent-pink rounded-2xl p-8 mb-8 text-center"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            viewport={{ once: true }}
          >
            <div className="flex justify-center mb-4">
              <div className="p-3 bg-white/20 rounded-lg">
                <Calendar className="w-8 h-8 text-white" />
              </div>
            </div>
            <motion.h1 
              id="vacation-pto-title"
              className="text-3xl font-extrabold text-white mb-2 font-manrope tracking-tight"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 }}
              viewport={{ once: true }}
            >
              Vacation & PTO Request
            </motion.h1>
            <p className="text-white/90 text-lg">
              Submit your time-off request
            </p>
          </motion.div>

          {/* Form */}
          <motion.div
            className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            viewport={{ once: true }}
          >
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Full Name */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.4 }}
                viewport={{ once: true }}
              >
                <label 
                  htmlFor="full_name" 
                  className="block text-sm font-semibold text-gray-900 mb-2 flex items-center"
                >
                  <User className="w-4 h-4 mr-2 text-accent" />
                  Full Name *
                </label>
                <input
                  {...register('full_name')}
                  type="text"
                  id="full_name"
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-accent focus:border-accent transition-colors duration-200 ${
                    errors.full_name ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter your full name"
                  aria-required="true"
                  aria-invalid={errors.full_name ? 'true' : 'false'}
                />
                {errors.full_name && (
                  <p className="mt-1 text-sm text-red-600" role="alert">
                    {errors.full_name.message}
                  </p>
                )}
              </motion.div>

              {/* Email */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.5 }}
                viewport={{ once: true }}
              >
                <label 
                  htmlFor="email" 
                  className="block text-sm font-semibold text-gray-900 mb-2 flex items-center"
                >
                  <Mail className="w-4 h-4 mr-2 text-accent" />
                  Email *
                </label>
                <input
                  {...register('email')}
                  type="email"
                  id="email"
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-accent focus:border-accent transition-colors duration-200 ${
                    errors.email ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="your.email@hybecorp.com"
                  aria-required="true"
                  aria-invalid={errors.email ? 'true' : 'false'}
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-600" role="alert">
                    {errors.email.message}
                  </p>
                )}
              </motion.div>

              {/* Status While Away */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.6 }}
                viewport={{ once: true }}
              >
                <label 
                  htmlFor="status_while_away" 
                  className="block text-sm font-semibold text-gray-900 mb-2 flex items-center"
                >
                  <Clock className="w-4 h-4 mr-2 text-accent" />
                  Status while away *
                </label>
                <select
                  {...register('status_while_away')}
                  id="status_while_away"
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-accent focus:border-accent transition-colors duration-200 ${
                    errors.status_while_away ? 'border-red-500' : 'border-gray-300'
                  }`}
                  aria-required="true"
                  aria-invalid={errors.status_while_away ? 'true' : 'false'}
                >
                  <option value="">Select status...</option>
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {errors.status_while_away && (
                  <p className="mt-1 text-sm text-red-600" role="alert">
                    {errors.status_while_away.message}
                  </p>
                )}
              </motion.div>

              {/* Date Range */}
              <motion.div
                className="grid md:grid-cols-2 gap-4"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.7 }}
                viewport={{ once: true }}
              >
                <div>
                  <label 
                    htmlFor="start_date" 
                    className="block text-sm font-semibold text-gray-900 mb-2"
                  >
                    Start Date *
                  </label>
                  <input
                    {...register('start_date')}
                    type="date"
                    id="start_date"
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-accent focus:border-accent transition-colors duration-200 ${
                      errors.start_date ? 'border-red-500' : 'border-gray-300'
                    }`}
                    aria-required="true"
                    aria-invalid={errors.start_date ? 'true' : 'false'}
                  />
                  {errors.start_date && (
                    <p className="mt-1 text-sm text-red-600" role="alert">
                      {errors.start_date.message}
                    </p>
                  )}
                </div>

                <div>
                  <label 
                    htmlFor="end_date" 
                    className="block text-sm font-semibold text-gray-900 mb-2"
                  >
                    End Date *
                  </label>
                  <input
                    {...register('end_date')}
                    type="date"
                    id="end_date"
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-accent focus:border-accent transition-colors duration-200 ${
                      errors.end_date ? 'border-red-500' : 'border-gray-300'
                    }`}
                    aria-required="true"
                    aria-invalid={errors.end_date ? 'true' : 'false'}
                  />
                  {errors.end_date && (
                    <p className="mt-1 text-sm text-red-600" role="alert">
                      {errors.end_date.message}
                    </p>
                  )}
                </div>
              </motion.div>

              {/* Manager */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.8 }}
                viewport={{ once: true }}
              >
                <label 
                  htmlFor="manager_email" 
                  className="block text-sm font-semibold text-gray-900 mb-2 flex items-center"
                >
                  <Users className="w-4 h-4 mr-2 text-accent" />
                  Manager *
                </label>
                <select
                  {...register('manager_email')}
                  id="manager_email"
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-accent focus:border-accent transition-colors duration-200 ${
                    errors.manager_email ? 'border-red-500' : 'border-gray-300'
                  }`}
                  aria-required="true"
                  aria-invalid={errors.manager_email ? 'true' : 'false'}
                >
                  <option value="">Select your manager...</option>
                  {MANAGERS.map((manager) => (
                    <option key={manager.value} value={manager.value}>
                      {manager.label}
                    </option>
                  ))}
                </select>
                {errors.manager_email && (
                  <p className="mt-1 text-sm text-red-600" role="alert">
                    {errors.manager_email.message}
                  </p>
                )}
              </motion.div>

              {/* Comments */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.9 }}
                viewport={{ once: true }}
              >
                <label 
                  htmlFor="comments" 
                  className="block text-sm font-semibold text-gray-900 mb-2 flex items-center"
                >
                  <MessageSquare className="w-4 h-4 mr-2 text-accent" />
                  Comments (optional)
                </label>
                <textarea
                  {...register('comments')}
                  id="comments"
                  rows={4}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-accent transition-colors duration-200 resize-none"
                  placeholder="Additional information or special requests..."
                />
              </motion.div>

              {/* Video Confirmation Section */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 1.0 }}
                viewport={{ once: true }}
              >
                <label className="block text-sm font-semibold text-gray-900 mb-3 flex items-center">
                  <Video className="w-4 h-4 mr-2 text-accent" />
                  Confirmación en Video *
                </label>
                
                <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
                  {!videoConfirmed ? (
                    <div className="text-center">
                      <Video className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600 mb-4">
                        Graba un video confirmando tu solicitud de vacaciones
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowVideoRecorder(true)}
                        disabled={!canRecordVideo}
                        className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-colors duration-200 ${
                          canRecordVideo
                            ? 'bg-accent text-white hover:bg-accent-pink'
                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        }`}
                      >
                        <Video className="w-5 h-5" />
                        <span>Grabar confirmación</span>
                      </button>
                      {!canRecordVideo && (
                        <p className="text-xs text-gray-500 mt-2">
                          Completa tu nombre y fechas primero
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="text-center">
                      <div className="flex items-center justify-center space-x-2 mb-4">
                        <CheckCircle className="w-6 h-6 text-green-600" />
                        <span className="text-green-700 font-semibold">
                          Video confirmado
                        </span>
                      </div>
                      <p className="text-gray-600 mb-4">
                        Tu confirmación en video ha sido grabada correctamente
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setVideoConfirmed(false);
                          setVideoUrl(null);
                        }}
                        className="text-accent hover:text-accent-pink transition-colors duration-200 text-sm underline"
                      >
                        Grabar de nuevo
                      </button>
                    </div>
                  )}

                  <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <div className="flex items-start space-x-2">
                      <div className="text-sm">🔒</div>
                      <p className="text-xs text-blue-800">
                        Tu video se guarda solo como constancia interna de RH. Acceso restringido a RH y a ti.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Submit Button */}
              <motion.div
                className="pt-4"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 1.1 }}
                viewport={{ once: true }}
              >
                <button
                  type="submit"
                  disabled={isSubmitting || !videoConfirmed}
                  className={`w-full flex items-center justify-center px-6 py-4 rounded-lg font-semibold text-white transition-all duration-200 ${
                    isSubmitting || !videoConfirmed
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-accent hover:bg-accent-pink hover:shadow-lg transform hover:-translate-y-0.5'
                  }`}
                  aria-disabled={isSubmitting || !videoConfirmed}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Enviando solicitud...
                    </>
                  ) : !videoConfirmed ? (
                    <>
                      <Video className="w-5 h-5 mr-2" />
                      Graba tu confirmación primero
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5 mr-2" />
                      Submit Request
                    </>
                  )}
                </button>
                
                {!videoConfirmed && (
                  <p className="mt-2 text-sm text-gray-500 text-center">
                    Necesitas grabar tu confirmación en video antes de enviar la solicitud
                  </p>
                )}
              </motion.div>
            </form>
          </motion.div>

          {/* Information Card */}
          <motion.div
            className="mt-8 bg-blue-50 border border-blue-200 rounded-2xl p-6"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 1.2 }}
            viewport={{ once: true }}
          >
            <div className="flex items-start space-x-3">
              <div className="text-2xl">ℹ️</div>
              <div>
                <h3 className="text-lg font-semibold text-blue-900 mb-2">
                  Important Information
                </h3>
                <ul className="text-blue-800 space-y-1 text-sm">
                  <li>• Submit requests at least 2 weeks in advance when possible</li>
                  <li>• Your manager will receive an email notification</li>
                  <li>• Video confirmation replaces traditional document signing</li>
                  <li>• You'll receive confirmation once your request is processed</li>
                  <li>• For urgent requests, please contact HR directly</li>
                </ul>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.section>

      {/* Video Recorder Modal */}
      <VideoRecorder
        isOpen={showVideoRecorder}
        onClose={() => setShowVideoRecorder(false)}
        onVideoConfirmed={handleVideoConfirmed}
        employeeName={watchedValues.full_name || ''}
        startDate={watchedValues.start_date || ''}
        endDate={watchedValues.end_date || ''}
      />

      {/* Toast Notification */}
      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={hideToast}
      />
    </>
  );
};

export default VacationPTORequest;