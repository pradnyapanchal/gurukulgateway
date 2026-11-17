// components/landing-editor/FiltersStep.tsx – Step 2: Filters UI (placeholder)
import React from 'react';
import { Input, Button, Select } from '../../components/ui';

interface Props {
  filters: Record<string, any>;
  setFilters: (f: Record<string, any>) => void;
  onNext: () => void;
  onBack: () => void;
}

export default function FiltersStep({ filters, setFilters, onNext, onBack }: Props) {
  // In a real implementation you would fetch dropdown options (states, cities, etc.)
  const [type, setType] = React.useState(filters.type || '');
  const [city, setCity] = React.useState(filters.city || '');
  const [board, setBoard] = React.useState(filters.board || '');

  const handleNext = () => {
    setFilters({ ...filters, type, city, board });
    onNext();
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Step 2 – Filters</h2>
      <Select
        options={[{ value: '', label: 'Any type' }, { value: 'Boarding', label: 'Boarding' }, { value: 'Day', label: 'Day' }]}
        value={type}
        onChange={setType}
      />
      <Input placeholder="City" value={city} onChange={e => setCity(e.target.value)} />
      <Select
        options={[{ value: '', label: 'Any board' }, { value: 'CBSE', label: 'CBSE' }, { value: 'ICSE', label: 'ICSE' }]}
        value={board}
        onChange={setBoard}
      />
      <div className="flex gap-2">
        <Button variant="link" onClick={onBack}>Back</Button>
        <Button onClick={handleNext}>Next</Button>
      </div>
    </div>
  );
}
