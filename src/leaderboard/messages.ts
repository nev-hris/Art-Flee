/* =====================================================================
   LEADERBOARD TEXT — every message the leaderboard shows, in one place.
   Change the wording here; nothing else needs to change.
   ===================================================================== */
export const LB_TEXT = {
  // Leaderboard screen
  title: 'Fastest Thieves',
  loading: 'Dusting off the record books…',
  empty: 'No times yet. Be the first to set one!',
  levelLabel: (n: number) => `Level ${n}`,

  // "Submit your time" box (level complete and the newspaper ending)
  yourTime: 'Your time',
  namePlaceholder: 'Your name',
  submit: 'Submit time',
  sending: 'Sending…',
  sent: 'Saved!',
  sentMessage: "Your time is on the leaderboard. Sneaky!",
  nameMissing: 'Type a name first (up to 12 characters).',
  skipped: 'Skipped levels can’t go on the leaderboard.',

  // When something goes wrong (the game keeps working either way)
  notConfigured: 'The online leaderboard isn’t set up here, but your best times are still saved on this device.',
  offline: 'You seem to be offline. The leaderboard will be back when you are!',
  timeout: 'The leaderboard is taking too long to answer. Try again in a moment.',
  rejected: 'That time couldn’t be saved. Check the name and try again.',
  failed: 'The leaderboard is napping right now. Try again later!',
};
