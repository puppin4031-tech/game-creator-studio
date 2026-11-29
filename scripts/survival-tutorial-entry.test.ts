import { expect, test } from 'bun:test';
import { shouldShowStoryIntro, storySeenKey } from '../src/lib/survival/tutorialEntry';

test('first-time players see the story before the survival guide', () => {
  expect(shouldShowStoryIntro({ tutorialCompleted: false, storySeen: false, freshGuestStart: false })).toBe(true);
});

test('a new guest game starts with the intro even after a prior guest game', () => {
  expect(shouldShowStoryIntro({ tutorialCompleted: true, storySeen: true, freshGuestStart: true })).toBe(true);
});

test('completed accounts and returning story viewers do not replay automatically', () => {
  expect(shouldShowStoryIntro({ tutorialCompleted: true, storySeen: false, freshGuestStart: false })).toBe(false);
  expect(shouldShowStoryIntro({ tutorialCompleted: false, storySeen: true, freshGuestStart: false })).toBe(false);
});

test('guest and separate accounts never share a story completion switch', () => {
  expect(storySeenKey(null)).not.toBe(storySeenKey('account-a'));
  expect(storySeenKey('account-a')).not.toBe(storySeenKey('account-b'));
});