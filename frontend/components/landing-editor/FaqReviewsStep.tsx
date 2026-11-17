// components/landing-editor/FaqReviewsStep.tsx – Step 5: FAQs & Reviews toggles (simplified)
import React from 'react';
import { Input, Button, Table } from '../../components/ui';

interface FaqItem { id?: number; question: string; answer: string; order?: number }

interface Props {
  faqs: FaqItem[];
  setFaqs: (f: FaqItem[]) => void;
  reviewsEnabled: boolean;
  setReviewsEnabled: (v: boolean) => void;
  onNext: () => void;
  onBack: () => void;
}

export default function FaqReviewsStep({
  faqs,
  setFaqs,
  reviewsEnabled,
  setReviewsEnabled,
  onNext,
  onBack,
}: Props) {
  const [question, setQuestion] = React.useState('');
  const [answer, setAnswer] = React.useState('');

  const addFaq = () => {
    if (question.trim() && answer.trim()) {
      setFaqs([...faqs, { question, answer, order: faqs.length }]);
      setQuestion('');
      setAnswer('');
    }
  };

  const removeFaq = (idx: number) => {
    setFaqs(faqs.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Step 5 – FAQs & Reviews</h2>
      <div className="border p-2">
        <h3 className="font-medium mb-2">Add FAQ</h3>
        <Input placeholder="Question" value={question} onChange={e => setQuestion(e.target.value)} />
        <textarea
          className="border rounded w-full p-1 mt-1"
          rows={3}
          placeholder="Answer (HTML allowed)"
          value={answer}
          onChange={e => setAnswer(e.target.value)}
        />
        <Button className="mt-2" onClick={addFaq}>Add</Button>
      </div>

      {faqs.length > 0 && (
        <Table
          columns={[
            { header: 'Question', accessor: 'question' },
            { header: 'Answer', accessor: 'answer', cell: (a: string) => <div dangerouslySetInnerHTML={{ __html: a }} /> },
            { header: 'Actions', accessor: 'id', cell: (_: any, rowIndex: number) => (
              <Button variant="link" onClick={() => removeFaq(rowIndex)}>Remove</Button>
            ) },
          ]}
          data={faqs}
        />
      )}

      <label className="inline-flex items-center mt-4">
        <input type="checkbox" checked={reviewsEnabled} onChange={e => setReviewsEnabled(e.target.checked)} className="mr-2" />
        <span>Show reviews block on this page</span>
      </label>

      <div className="flex gap-2 mt-4">
        <Button variant="link" onClick={onBack}>Back</Button>
        <Button onClick={onNext}>Next</Button>
      </div>
    </div>
  );
}
