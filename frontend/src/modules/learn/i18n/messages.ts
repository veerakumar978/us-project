import type { LearnLanguage } from '../../../shared/api/learn';

export interface LearnMessages {
  brandTitle: string;
  philosophy: string;
  noAiBadge: string;
  navHome: string;
  navExplore: string;
  navPaths: string;
  navProjects: string;
  navAssessments: string;
  navLab: string;
  navLive: string;
  navMentors: string;
  navRevision: string;
  navCommunity: string;
  navCertificates: string;
  navPortfolio: string;
  navMyLearning: string;
  navResources: string;
  navSaved: string;
  enrolNow: string;
  continueLearning: string;
  markComplete: string;
  completed: string;
  previewLesson: string;
  languageLabel: string;
}

export const LEARN_MESSAGES: Record<LearnLanguage, LearnMessages> = {
  en: {
    brandTitle: 'U LEARN Ecosystem',
    philosophy: 'LEARN → PRACTISE → BUILD → ASSESS → ACHIEVE → CONNECT',
    noAiBadge: 'Deterministic · Zero AI',
    navHome: 'Home',
    navExplore: 'Courses',
    navPaths: 'Paths',
    navProjects: 'Projects',
    navAssessments: 'Assess',
    navLab: 'Lab',
    navLive: 'Live',
    navMentors: 'Mentors',
    navRevision: 'Revision',
    navCommunity: 'Community',
    navCertificates: 'Certificates',
    navPortfolio: 'Career Bridge',
    navMyLearning: 'My Learning',
    navResources: 'Resources',
    navSaved: 'Saved',
    enrolNow: 'Enrol in Course',
    continueLearning: 'Continue Learning',
    markComplete: 'Mark Lesson Complete',
    completed: 'Completed',
    previewLesson: 'Preview',
    languageLabel: 'Language',
  },
  te: {
    brandTitle: 'U LEARN ఎకోసిస్టమ్',
    philosophy: 'నేర్చుకోండి → అభ్యాసం → నిర్మాణం → మూల్యాంకనం → సాధించండి',
    noAiBadge: 'నిర్ణయాత్మక · AI లేదు',
    navHome: 'హోమ్',
    navExplore: 'కోర్సులు',
    navPaths: 'మార్గాలు',
    navProjects: 'ప్రాజెక్టులు',
    navAssessments: 'పరీక్షలు',
    navLab: 'ల్యాబ్',
    navLive: 'లైవ్',
    navMentors: 'మెంటర్లు',
    navRevision: 'పునశ్చరణ',
    navCommunity: 'సమాజం',
    navCertificates: 'సర్టిఫికెట్లు',
    navPortfolio: 'కెరీర్ బ్రిడ్జ్',
    navMyLearning: 'నా అభ్యాసం',
    navResources: 'వనరులు',
    navSaved: 'సేవ్ చేసినవి',
    enrolNow: 'కోర్సులో చేరండి',
    continueLearning: 'కొనసాగించండి',
    markComplete: 'పాఠం పూర్తయింది',
    completed: 'పూర్తయింది',
    previewLesson: 'ప్రివ్యూ',
    languageLabel: 'భాష',
  },
  hi: {
    brandTitle: 'U LEARN इकोसिस्टम',
    philosophy: 'सीखें → अभ्यास → निर्माण → मूल्यांकन → उपलब्धियाँ',
    noAiBadge: 'निर्धारित · बिना AI',
    navHome: 'होम',
    navExplore: 'कोर्स',
    navPaths: 'मार्ग',
    navProjects: 'प्रोजेक्ट्स',
    navAssessments: 'परीक्षाएँ',
    navLab: 'लैब',
    navLive: 'लाइव',
    navMentors: 'मेंटर',
    navRevision: 'पुनरावृत्ति',
    navCommunity: 'समुदाय',
    navCertificates: 'प्रमाणपत्र',
    navPortfolio: 'करियर ब्रिज',
    navMyLearning: 'मेरी पढ़ाई',
    navResources: 'संसाधन',
    navSaved: 'सहेजे गए',
    enrolNow: 'कोर्स में जुड़ें',
    continueLearning: 'पढ़ाई जारी रखें',
    markComplete: 'पाठ पूर्ण चिह्नित करें',
    completed: 'पूर्ण',
    previewLesson: 'पूर्वावलोकन',
    languageLabel: 'भाषा',
  },
};

export const LANGUAGE_NAMES: Record<LearnLanguage, string> = {
  en: 'English',
  te: 'తెలుగు (Telugu)',
  hi: 'हिन्दी (Hindi)',
};
