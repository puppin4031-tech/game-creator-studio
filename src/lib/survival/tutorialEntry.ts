export function storySeenKey(userId: string | null): string {
  return `colonion.storyTutorialSeen.${userId ?? 'guest'}.v1`;
}

export function shouldShowStoryIntro(input: {
  tutorialCompleted: boolean;
  storySeen: boolean;
  freshGuestStart: boolean;
}): boolean {
  if (input.freshGuestStart) return true;
  return !input.tutorialCompleted && !input.storySeen;
}