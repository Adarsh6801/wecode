/** What the app says for itself. Translated once, then kept in memory. */
export const PHRASES = {
  problem_opened: 'Say start to begin, or ask me to read the problem.',
  language_chosen: 'Okay. Say continue when you are ready.',
  language_changed: 'Okay, I will speak this language now.',
  not_understood: 'I did not get that. Say help to hear what you can say.',
  confirm_end: 'Do you want to end this session? Say yes or no.',
  which_one: 'Which one do you mean? Say one or two.',
  help_language: 'Say the name of your language, and then say continue.',
  help_home:
    'You can open a week, name a problem to start it, say continue, ask for the problem of the day, practise your weak ones, ask for a mock interview, or ask about your progress.',
  help_problem:
    'You can say start, ask me to read the problem, choose practice or interview, or go back.',
  help_session:
    'Just talk to your tutor. You can also ask for a hint, open the code, ask how much time is left, or end the session.',
  help_code: 'You can ask me to check your code, or close this.',
  help_trace: 'You can say next, back, start again or close.',
  help_end: 'Say yes to end the session, or no to keep going.',
  help_choice: 'Say one, two, or no.',
  help_summary:
    'You can ask for your score, practise again, go to the next problem, or go home.',
} as const;

export type PhraseName = keyof typeof PHRASES;
export const PHRASE_NAMES = Object.keys(PHRASES) as [
  PhraseName,
  ...PhraseName[],
];
