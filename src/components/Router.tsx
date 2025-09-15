import React from 'react';
import { motion } from 'framer-motion';
import VacationPTORequest from './sections/VacationPTORequest';
import BusinessTravelNotification from './sections/BusinessTravelNotification';
import ITEquipmentRequest from './sections/ITEquipmentRequest';
import { ArrowLeft, Home } from 'lucide-react';

interface RouterProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

const Router: React.FC<RouterProps> = ({ currentPath, onNavigate }) => {
  const renderBackButton = () => (
    <motion.div
      className="fixed top-4 left-4 z-50"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
    >
      <button
        onClick={() => onNavigate('/')}
        className="flex items-center space-x-2 px-4 py-2 bg-white shadow-lg rounded-lg border border-gray-200 hover:shadow-xl transition-all duration-200 text-gray-700 hover:text-accent"
        aria-label="Volver al inicio"
      >
        <ArrowLeft className="w-4 h-4" />
        <span className="text-sm font-medium">Volver al inicio</span>
      </button>
    </motion.div>
  );

  const renderBreadcrumb = (title: string) => (
    <motion.div
      className="bg-gray-50 border-b border-gray-200 py-4 px-8"
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="max-w-4xl mx-auto">
        <nav className="flex items-center space-x-2 text-sm text-gray-600">
          <button
            onClick={() => onNavigate('/')}
            className="flex items-center hover:text-accent transition-colors duration-200"
          >
            <Home className="w-4 h-4 mr-1" />
            Inicio
          </button>
          <span>/</span>
          <span className="text-gray-900 font-medium">{title}</span>
        </nav>
      </div>
    </motion.div>
  );

  switch (currentPath) {
    case '/vacaciones':
      return (
        <div className="min-h-screen bg-white">
          {renderBackButton()}
          {renderBreadcrumb('Solicitud de Vacaciones')}
          <VacationPTORequest />
        </div>
      );

    case '/viajenegocios':
      return (
        <div className="min-h-screen bg-white">
          {renderBackButton()}
          {renderBreadcrumb('Notificación de Viaje de Negocios')}
          <BusinessTravelNotification />
        </div>
      );

    case '/equipoit':
      return (
        <div className="min-h-screen bg-white">
          {renderBackButton()}
          {renderBreadcrumb('Solicitud de Equipo IT')}
          <ITEquipmentRequest />
        </div>
      );

    default:
      return null;
  }
};

export default Router;