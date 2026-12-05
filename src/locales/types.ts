/**
 * Everything the rules need to know about one language.
 *
 * Labels are complete button texts, written as they appear on websites. They
 * are compared exactly, ignoring case, accents, and closing punctuation.
 *
 * Patterns are tested against normalized text, so write them in lowercase and
 * without accents ("cerez", not "Çerez"), and without flags.
 */
export type Locale = {
  /** Buttons that decline all optional cookies, including "necessary only" choices. */
  reject: string[];
  /**
   * Short labels such as "Deny", too vague on their own. They count only on the
   * reject button of a platform in `src/platforms.ts`. Never "reject and subscribe".
   */
  platformReject: string[];
  /** Buttons that open the detailed cookie settings. */
  manage: string[];
  /** Like `manage`, but only on the settings button of a platform in `src/platforms.ts`. */
  platformManage: string[];
  /** Like `manage`, but also common on ordinary menus, so extra checks apply. */
  moreOptions: string[];
  /** Buttons that save the current selection. Never an "accept all" button. */
  save: string[];
  /** Buttons that dismiss a website's notification prompt. */
  dismiss: string[];

  /** The word for cookies, which marks a consent interface. */
  cookie: RegExp;
  /** The word for notifications in a notification prompt. */
  notification: RegExp;
  /** Words that ask for permission in a notification prompt. */
  permission: RegExp;

  // Categories of a consent switch, checked in this order.
  /** Opt-out wording, where switching off would mean consent. Such switches are never touched. */
  optOut: RegExp;
  /** Negated wording such as "non-essential", which must win over `necessary`. */
  nonEssential: RegExp;
  /** Necessary cookies, which always stay as they are. */
  necessary: RegExp;
  /** Optional purposes such as advertising and analytics, which are switched off. */
  optional: RegExp;
};
