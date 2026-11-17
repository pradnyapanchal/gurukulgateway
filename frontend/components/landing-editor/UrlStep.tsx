// components/landing-editor/UrlStep.tsx – Step 1: URL & slug
import React from 'react';
import { Input, Button } from '../../components/ui';

interface Props {
  url: string;
  setUrl: (v: string) => void;
  onNext: () => void;
  reservedWords?: string[];
}

export default function UrlStep({ url, setUrl, onNext, reservedWords = [] }: Props) {
  const [error, setError] = React.useState<string>('');

  const validate = () => {
    if (!url) return 'URL cannot be empty';
    if (!/^\/[a-z0-9-]+$/.test('/' + url)) return 'URL must contain only letters, numbers and hyphens';
    const slug = url.replace(/^\//, '');
    if (reservedWords.includes(slug)) return 'This slug is reserved';
    return '';
  };

  const handleNext = () => {
    const err = validate();
    if (err) setError(err);
    else {
      setError('');
      onNext();
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Step 1 – URL & Slug</h2>
      <Input
        placeholder="landing-page-slug"
        value={url}
        onChange={e => setUrl(e.target.value)}
      />
      {error && <p className="text-red-600">{error}</p>}
      <Button onClick={handleNext}>Next</Button>
    </div>
  );
}
