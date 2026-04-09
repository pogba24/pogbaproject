import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      // Auth
      "login": "Login",
      "register": "Register",
      "email": "Email",
      "password": "Password",
      "name": "Name",
      "role": "Role",
      "logout": "Logout",
      
      // Navigation
      "dashboard": "Dashboard",
      "programs": "Programs",
      "modules": "Modules",
      "learners": "Learners",
      "grades": "Grades",
      "attendance": "Attendance",
      "sessions": "Sessions",
      "users": "Users",
      
      // Common
      "add": "Add",
      "edit": "Edit",
      "delete": "Delete",
      "save": "Save",
      "cancel": "Cancel",
      "search": "Search",
      "actions": "Actions",
      "status": "Status",
      "active": "Active",
      "inactive": "Inactive",
      
      // Dashboard
      "total_learners": "Total Learners",
      "active_learners": "Active Learners",
      "total_programs": "Total Programs",
      "total_modules": "Total Modules",
      
      // Learners
      "student_id": "Student ID",
      "first_name": "First Name",
      "last_name": "Last Name",
      "phone": "Phone",
      "date_of_birth": "Date of Birth",
      "address": "Address",
      "program": "Program",
      "session": "Session",
      
      // Grades
      "continuous_assessment": "Continuous Assessment",
      "final_exam": "Final Exam",
      "average": "Average",
      "passed": "Passed",
      "failed": "Failed",
      
      // Attendance
      "present": "Present",
      "absent": "Absent",
      "late": "Late",
      "justified": "Justified",
      "date": "Date",
      
      // Roles
      "administrator": "Administrator",
      "director": "Director",
      "training_manager": "Training Manager",
      "instructor": "Instructor",
      "accountant": "Accountant",
      "secretary": "Secretary",
      "learner": "Learner",
      "partner_company": "Partner Company",
      "recent_activity": "Recent Activity",
      "no_recent_activity": "No recent activity",
      "quick_actions": "Quick Actions",
      "use_navigation_menu": "Use the navigation menu to access different sections",
      "filter_by_program": "Filter by Program",
      "description": "Description"
    }
  },
  fr: {
    translation: {
      // Auth
      "login": "Connexion",
      "register": "S'inscrire",
      "email": "Email",
      "password": "Mot de passe",
      "name": "Nom",
      "role": "Rôle",
      "logout": "Déconnexion",
      
      // Navigation
      "dashboard": "Tableau de bord",
      "programs": "Programmes",
      "modules": "Modules",
      "learners": "Apprenants",
      "grades": "Notes",
      "attendance": "Présence",
      "sessions": "Sessions",
      "users": "Utilisateurs",
      
      // Common
      "add": "Ajouter",
      "edit": "Modifier",
      "delete": "Supprimer",
      "save": "Enregistrer",
      "cancel": "Annuler",
      "search": "Rechercher",
      "actions": "Actions",
      "status": "Statut",
      "active": "Actif",
      "inactive": "Inactif",
      
      // Dashboard
      "total_learners": "Total Apprenants",
      "active_learners": "Apprenants Actifs",
      "total_programs": "Total Programmes",
      "total_modules": "Total Modules",
      
      // Learners
      "student_id": "ID Étudiant",
      "first_name": "Prénom",
      "last_name": "Nom",
      "phone": "Téléphone",
      "date_of_birth": "Date de naissance",
      "address": "Adresse",
      "program": "Programme",
      "session": "Session",
      
      // Grades
      "continuous_assessment": "Contrôle Continu",
      "final_exam": "Examen Final",
      "average": "Moyenne",
      "passed": "Réussi",
      "failed": "Échoué",
      
      // Attendance
      "present": "Présent",
      "absent": "Absent",
      "late": "En retard",
      "justified": "Justifié",
      "date": "Date",
      
      // Roles
      "administrator": "Administrateur",
      "director": "Directeur",
      "training_manager": "Responsable Formation",
      "instructor": "Formateur",
      "accountant": "Comptable",
      "secretary": "Secrétaire",
      "learner": "Apprenant",
      "partner_company": "Entreprise Partenaire",
      "recent_activity": "Activité Récente",
      "no_recent_activity": "Aucune activité récente",
      "quick_actions": "Actions Rapides",
      "use_navigation_menu": "Utilisez le menu de navigation pour accéder aux différentes sections",
      "filter_by_program": "Filtrer par Programme",
      "description": "Description"
    }
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;