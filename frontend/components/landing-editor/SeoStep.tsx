// components/landing-editor/SeoStep.tsx – Step 3: SEO fields
import React from 'react';
import { Input, Button } from '../../components/ui';

interface Props {
  seo: { title: string; description: string; noIndex: boolean };
  setSeo: (s: { title: string; description: string; noIndex: boolean }) => void;
  onNext: () => void;
  onBack: () => void;
}

export default function SeoStep({ seo, setSeo, onNext, onBack }: Props) {
  const [title, setTitle] = React.useState(seo.title || '');
  const [description, setDescription] = React.useState(seo.description || '');
  const [noIndex, setNoIndex] = React.useState(seo.noIndex || false);

  const charCount = (s: string) => s.length;

  const handleNext = () => {
    setSeo({ title, description, noIndex });
    onNext();
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Step 3 – SEO</h2>
      <label className="block">
        <span className="font-medium">Meta Title (max 60 chars)</span>
        <Input value={title} maxLength={60} onChange={e => setTitle(e.target.value)} />
        <small>{charCount(title)}/60</small>
      </label>
      <label className="block">
        <span className="font-medium">Meta Description (max 160 chars)</span>
        <Input value={description} maxLength={160} onChange={e => setDescription(e.target.value)} />
        <small>{charCount(description)}/160</small>
      </label>
      <label className="inline-flex items-center mt-2">
        <input type="checkbox" checked={noIndex} onChange={e => setNoIndex(e.target.checked)} className="mr-2" />
        <span>No‑index (exclude from search engines)</span>
      </label>
      <div className="flex gap-2 mt-4">
        <Button variant="link" onClick={onBack}>Back</Button>
        <Button onClick={handleNext}>Next</Button>
      </div>
    </div>
  );
}
