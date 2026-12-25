import type { ReactNode } from 'react';
import { AffiliateLink } from './affiliate-link';
import { Price } from './blocks';

const goals: { id: string; goal: string; pick: string; free: ReactNode; pay: ReactNode; go: ReactNode }[] = [
  {
    id: 'habit', goal: 'Practise a little every day', pick: 'Coddy',
    free: 'Every course and certificate. You get 6 energy at a time, and one back every 4 hours.',
    pay: <>If the energy limit keeps stopping you. Plus is <Price plan="plus" period="monthly" /> a month.</>,
    go: <><AffiliateLink className="cta" product="coddy" placement="home-coddy-cta" href="/onboard">Start Coddy&apos;s free plan</AffiliateLink><a href="/coddy-review/">Read our Coddy review</a></>,
  },
  {
    id: 'web', goal: 'Build websites', pick: 'Scrimba',
    free: '26 of its 75 courses, including HTML and CSS, JavaScript and React.',
    pay: <>For career paths and certificates. Pro is <Price product="scrimba" plan="pro" period="yearly" /> a year or <Price product="scrimba" plan="pro" period="monthly" /> a month.</>,
    go: <><AffiliateLink className="cta" product="scrimba" placement="home-scrimba-cta" href="/learn-html-and-css-c0p">Try a free Scrimba course</AffiliateLink><a href="/scrimba-review/">Read our Scrimba review</a></>,
  },
  {
    id: 'deep', goal: 'Go deep on one topic', pick: 'Udemy',
    free: 'Some courses. We haven’t checked those.',
    pay: 'When you want one long course. Those we priced cost $9.99 to $12.99 in a sale on 21 Dec 2026, and most can be refunded within 30 days.',
    go: <a className="cta" href="/udemy-review/">See how to pick a Udemy course</a>,
  },
  {
    id: 'nothing', goal: 'Spend nothing', pick: 'freeCodeCamp',
    free: 'Everything. Pair it with the official docs.',
    pay: 'Never.',
    go: <a className="cta" href="/how-to-learn-coding-online/">See the free-first plan</a>,
  },
];

/** Home page: pick a goal, see the platform. Radios and CSS only (.picker in globals.css), so it works without JavaScript. */
export const GoalPicker = () => (
  <section className="picker" aria-label="Find your platform">
    <fieldset>
      <legend>I want to…</legend>
      <div className="picker-keys">
        {goals.map(({ id, goal }, i) => <label key={id}><input type="radio" name="goal" value={id} defaultChecked={i === 0} />{goal}</label>)}
      </div>
    </fieldset>
    <div className="picker-out" aria-live="polite">
      {goals.map(({ id, pick, free, pay, go }) => (
        <div className="pick" data-goal={id} key={id}>
          <h2>{pick}</h2>
          <dl><div><dt>Free</dt><dd>{free}</dd></div><div><dt>Worth paying</dt><dd>{pay}</dd></div></dl>
          <div className="pick-go">{go}</div>
        </div>
      ))}
    </div>
    <p className="kn-source">US prices. Coddy checked 21 Dec 2026. Scrimba checked 20 Dec 2026, its monthly price from an article of 9 Jun 2026.</p>
  </section>
);
