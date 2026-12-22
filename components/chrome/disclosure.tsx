'use client';

import { useEffect, useState } from 'react';

/** Filled in after mount, so the sentence is not in the server HTML. The wrapper reserves its height. */
function Mounted({ children }: { children: React.ReactNode }) {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(true), []);
  return on ? children : null;
}

export const DisclosureText = ({ names }: { names: string }) => (
  <Mounted>We earn a commission if you buy through the {names} links on this page. It doesn&apos;t change your price or what we recommend. <a href="/disclosure/">How that works</a></Mounted>
);

export const CtaNote = () => <Mounted>We earn a commission if you buy through this link. It doesn&apos;t change your price.</Mounted>;
