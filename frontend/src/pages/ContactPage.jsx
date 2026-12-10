import React, { useState } from 'react';
import { useSEO } from '../hooks/useSEO';
import Breadcrumbs from '../components/common/Breadcrumbs';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  useSEO({ title: 'Contact Us | Toolify', description: 'Get in touch with the Toolify team for bug reports, tool requests, or partnership inquiries.', canonicalPath: '/contact' });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSent(true);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Breadcrumbs items={[{ label: 'Contact Us' }]} />
      <div className="card p-8">
        <h1 className="text-3xl font-extrabold">Contact Us</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Have a bug report, feature request, or feedback? Send us a message below.</p>
        {sent ? (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            Thank you, {name}. Your message has been validated locally. Connect your preferred form endpoint (Formspree, Resend, or Flask `/api/contact`) in production to receive submissions.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div><label className="mb-1 block text-xs font-medium">Name</label><input required value={name} onChange={(e) => setName(e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium">Email</label><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium">Message</label><textarea required rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className="input-field" /></div>
            <button type="submit" className="btn-primary">Send Message</button>
          </form>
        )}
      </div>
    </div>
  );
}
