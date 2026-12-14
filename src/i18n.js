const STRINGS = {
  he: {
    launcher: 'מסנן הפיד', openSettings: 'פתח הגדרות מסנן הפיד', title: 'מסנן הפיד',
    eyebrow: 'הפיד שלך, הבחירה שלך', close: 'סגור הגדרות', active: 'הסינון פעיל', localOnly: 'מקומי במכשיר',
    blocked: 'פוסטים מוסתרים כרגע', scanned: 'תיאורים נבדקו במסך הזה', wordsLabel: 'מה להוציא מהפיד?',
    wordsNote: 'מילה או ביטוי בכל שורה. כשיש התאמה בתיאור, כל הפוסט מסונן.', wordCount: count => `${count} ביטויים`,
    matchHelp: 'עברית ואנגלית · רווחים מיותרים מנוקים', modeLabel: 'איך לסנן?',
    modeCover: 'להסתיר ולהשאיר כפתור חשיפה', modeBlur: 'לטשטש עם הודעה וכפתור חשיפה', modeRemove: 'להעלים את הפוסט מהפיד',
    wholeWords: 'התאמה למילים שלמות בלבד', notice: 'הסינון מתבסס על תיאור הפוסט. הוא אינו מפענח טקסט מתוך תמונה או דיבור בסרטון. הודעות פרטיות ו־Stories אינם נסרקים.',
    import: 'ייבוא מ־Mutable / מקובץ', export: 'ייצוא ההגדרות', diagnostics: 'מצב המסנן ופרטי אבחון', reset: 'סנן שוב גם פוסטים שחשפתי',
    unsupported: 'בגרסה הזו הסינון פועל בפיד הראשי ובדף של פוסט בודד. הוא אינו פעיל במסך הנוכחי.',
    noCaptions: 'נמצאו פוסטים, אבל עדיין לא זוהו תיאורים לקריאה.',
    saved: 'נשמר. הפוסטים בעמוד נבדקו מחדש.', refreshed: 'הפוסטים נבדקו מחדש.', saveError: 'שמירת ההגדרות נכשלה.',
    importReady: 'הקובץ נטען. לחץ על שמירת ההגדרות כדי להחיל אותו.', exportReady: 'קובץ ההגדרות השמורות מוכן להורדה.',
    fileTooLarge: 'הקובץ גדול מדי. אפשר לייבא קובץ עד 1MB.', importError: 'ייבוא ההגדרות נכשל.',
    wordLimit: 'בדוק את אורך הרשימה', save: 'שמירת ההגדרות', privacy: 'ללא חשבון נוסף · ללא שליחת תוכן לשרת',
    language: 'שפת הממשק', languageAuto: 'לפי שפת האתר', languageHebrew: 'עברית', languageEnglish: 'English',
    mutedPost: 'הפוסט הזה הוסתר לפי רשימת הסינון שלך', reveal: 'הצג בכל זאת', blurTitle: 'הפוסט הוסתר', blurMessage: 'התיאור תאם למילות הסינון שלך',
    storage: 'אחסון', scope: 'היקף', homeFeed: 'הפיד הראשי', singlePost: 'פוסט בודד', inactive: 'לא פעיל',
    postsDetected: 'פוסטים שזוהו', captionsRead: 'תיאורים שנקראו', postsBlocked: 'פוסטים שסוננו', revealed: 'נחשפו',
    waiting: 'ממתינים לתיאור', videosPaused: 'סרטונים שהושהו',
    initializationError: 'מסנן הפיד לא נטען · לחץ לפרטים', installationError: 'בדוק את התקנת Userscripts ואת הרשאות התוסף.',
    errors: {
      'רשימת המילים אינה תקינה.': 'רשימת המילים אינה תקינה.',
      'אפשר להוסיף עד 500 מילים וביטויים.': 'אפשר להוסיף עד 500 מילים וביטויים.',
      'כל ביטוי צריך להיות טקסט.': 'כל ביטוי צריך להיות טקסט.',
      'כל ביטוי יכול להכיל עד 200 תווים.': 'כל ביטוי יכול להכיל עד 200 תווים.',
      'הקובץ אינו קובץ JSON תקין.': 'הקובץ אינו קובץ JSON תקין.',
      'מבנה הקובץ אינו נתמך.': 'מבנה הקובץ אינו נתמך.',
      'ייבוא מ־Mutable תומך במילות מפתח בלבד.': 'ייבוא מ־Mutable תומך במילות מפתח בלבד.',
      'אפשר לייבא קובץ של המסנן הזה או קובץ הגדרות של Mutable.': 'אפשר לייבא קובץ של המסנן הזה או קובץ הגדרות של Mutable.',
    },
  },
  en: {
    launcher: 'Feed filter', openSettings: 'Open feed filter settings', title: 'Feed filter',
    eyebrow: 'Your feed, your rules', close: 'Close settings', active: 'Filtering is on', localOnly: 'Stored on this device',
    blocked: 'Posts filtered on this screen', scanned: 'Captions checked on this screen', wordsLabel: 'What should be filtered?',
    wordsNote: 'Enter one word or phrase per line. A caption match filters the entire post.', wordCount: count => `${count} ${count === 1 ? 'phrase' : 'phrases'}`,
    matchHelp: 'English and Hebrew · Extra spaces are trimmed', modeLabel: 'How should a match appear?',
    modeCover: 'Hide it with a reveal button', modeBlur: 'Blur it with a notice and reveal button', modeRemove: 'Remove the post from the feed',
    wholeWords: 'Match whole words only', notice: 'Filtering uses post captions. It cannot read text in images or recognize speech in videos. Stories and direct messages are not scanned.',
    import: 'Import from Mutable / file', export: 'Export settings', diagnostics: 'Filter status and diagnostics', reset: 'Filter posts I revealed again',
    unsupported: 'Filtering is supported on the home feed and individual post pages. It is inactive on this screen.',
    noCaptions: 'Posts were found, but no readable captions have been detected yet.',
    saved: 'Saved. Posts on this page were checked again.', refreshed: 'Posts were checked again.', saveError: 'Could not save settings.',
    importReady: 'Settings loaded. Save to apply them.', exportReady: 'Your saved settings file is ready to download.',
    fileTooLarge: 'The file is too large. Import a file up to 1 MB.', importError: 'Could not import settings.',
    wordLimit: 'Check the list length', save: 'Save settings', privacy: 'No extra account · No content sent to a server',
    language: 'Interface language', languageAuto: 'Use website language', languageHebrew: 'עברית', languageEnglish: 'English',
    mutedPost: 'This post was filtered by your keyword list', reveal: 'Show anyway', blurTitle: 'Post hidden', blurMessage: 'Matched your keywords',
    storage: 'Storage', scope: 'Scope', homeFeed: 'home feed', singlePost: 'single post', inactive: 'inactive',
    postsDetected: 'Posts detected', captionsRead: 'Captions read', postsBlocked: 'Posts filtered', revealed: 'Revealed',
    waiting: 'Waiting for captions', videosPaused: 'Videos paused',
    initializationError: 'Feed filter did not load · Tap for details', installationError: 'Check the Userscripts installation and extension permissions.',
    errors: {
      'רשימת המילים אינה תקינה.': 'The keyword list is invalid.',
      'אפשר להוסיף עד 500 מילים וביטויים.': 'You can add up to 500 words and phrases.',
      'כל ביטוי צריך להיות טקסט.': 'Each phrase must be text.',
      'כל ביטוי יכול להכיל עד 200 תווים.': 'Each phrase can be up to 200 characters.',
      'הקובץ אינו קובץ JSON תקין.': 'The file is not valid JSON.',
      'מבנה הקובץ אינו נתמך.': 'This file structure is not supported.',
      'ייבוא מ־Mutable תומך במילות מפתח בלבד.': 'Mutable import supports keyword patterns only.',
      'אפשר לייבא קובץ של המסנן הזה או קובץ הגדרות של Mutable.': 'Import an InstaQuiet settings file or a Mutable settings file.',
      'הקובץ גדול מדי. אפשר לייבא קובץ עד 1MB.': 'The file is too large. Import a file up to 1 MB.',
    },
  },
};

export function resolveLanguage(preference = 'auto', documentLanguage = '', systemLanguage = '') {
  if (preference === 'he' || preference === 'en') return preference;
  const pageLanguage = String(documentLanguage).trim().toLowerCase();
  const language = pageLanguage || String(systemLanguage).trim().toLowerCase();
  return language.startsWith('he') ? 'he' : 'en';
}

export function t(language, key, ...args) {
  const value = STRINGS[language]?.[key] ?? STRINGS.en[key] ?? key;
  return typeof value === 'function' ? value(...args) : value;
}

export function translateError(error, language, fallbackKey = 'importError') {
  const message = typeof error === 'string' ? error : error?.message;
  return STRINGS[language]?.errors?.[message] ?? (language === 'en' ? t(language, fallbackKey) : message ?? t(language, fallbackKey));
}
