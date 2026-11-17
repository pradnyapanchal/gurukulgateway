// Minimal UI component library for the admin section
// This is a placeholder implementation; replace with your design system as needed.

import React from 'react';

export function Table({ columns, data }: { columns: any[]; data: any[] }) {
  return (
    <table className="min-w-full border">
      <thead>
        <tr>
          {columns.map((col, i) => (
            <th key={i} className="border px-2 py-1 text-left">
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, ri) => (
          <tr key={ri}>
            {columns.map((col, ci) => (
              <td key={ci} className="border px-2 py-1">
                {col.accessor === 'id' && col.cell ? col.cell(row[col.accessor]) : row[col.accessor]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className="border rounded px-2 py-1" {...props} />;
}

export function Select({ options, value, onChange }: { options: {value:string;label:string}[]; value: string; onChange: (v:string)=>void }) {
  return (
    <select className="border rounded px-2 py-1" value={value} onChange={e=>onChange(e.target.value)}>
      {options.map(opt=> (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  );
}

export function Button({
  children,
  onClick,
  variant,
  className = "",
  disabled,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: string;
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
}) {
  const base = "px-4 py-2 rounded";
  const style = variant === "link" ? "text-blue-600 underline" : "bg-blue-600 text-white";
  return (
    <button type={type} disabled={disabled} className={`${base} ${style} ${className}`} onClick={onClick}>
      {children}
    </button>
  );
}

export function Modal({ children }: { children: React.ReactNode }) {
  // Simple static modal placeholder – not functional
  return <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center"><div className="bg-white p-4 rounded">{children}</div></div>;
}
