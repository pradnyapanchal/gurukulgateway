// components/landing-editor/ContentStep.tsx – Step 4: Content fields
import React from 'react';
import { Input, Button } from '../../components/ui';

interface Props {
  content: { h1: string; intro: string; bottom: string };
  setContent: (c: { h1: string; intro: string; bottom: string }) => void;
  onNext: () => void;
  onBack: () => void;
}

export default function ContentStep({ content, setContent, onNext, onBack }: Props) {
  const [h1, setH1] = React.useState(content.h1 || '');
  const [intro, setIntro] = React.useState(content.intro || '');
  const [bottom, setBottom] = React.useState(content.bottom || '');

  const handleNext = () => {
    setContent({ h1, intro, bottom });
    onNext();
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Step 4 – Page Content</h2>
      <label className="block">
        <span className="font-medium">H1</span>
        <Input value={h1} onChange={e => setH1(e.target.value)} />
      </label>
      <label className="block">
        <span className="font-medium">Intro (HTML allowed)</span>
        <textarea className="border rounded w-full p-2" rows={4} value={intro} onChange={e => setIntro(e.target.value)} />
      </label>
      <label className="block">
        <span className="font-medium">Bottom content (HTML allowed)</span>
        <textarea className="border rounded w-full p-2" rows={4} value={bottom} onChange={e => setBottom(e.target.value)} />
      </label>
      <div className="flex gap-2 mt-4">
        <Button variant="link" onClick={onBack}>Back</Button>
        <Button onClick={handleNext}>Next</Button>
      </div>
    </div>
  );
}
