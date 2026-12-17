import React from 'react';
import { Link } from 'react-router-dom';

import Layout from '@/containers/Layout';

const About = () => {
  return (
    <Layout>
      <div className="card max-w-2xl mx-auto text-gray-700 leading-relaxed">
        <h2 className="text-3xl font-bold mb-4">Planning poker your team can keep using</h2>
        <p className="mb-6">
          PointPal helps remote teams estimate work together. Create a table, share the link, and
          everyone votes from their own phone or computer. Reveal the votes, talk through the gaps
          and move to the next issue.
        </p>

        <h3 className="text-xl font-semibold mb-2">Why it exists</h3>
        <p className="mb-6">
          My team needed a new estimation tool when the one we used started requiring a license. I
          also enjoyed modernizing a useful project that deserved another round of work. PointPal is
          the result, and it&apos;s free to use.
        </p>

        <h3 className="text-xl font-semibold mb-2">What you can do</h3>
        <ul className="list-disc pl-6 mb-6 space-y-1">
          <li>Invite teammates as guests. They only need a name.</li>
          <li>Vote with Fibonacci, T-shirt sizes, powers of 2, a linear scale or your own.</li>
          <li>Set a timer that stops, locks voting or reveals the votes when it ends.</li>
          <li>Import Jira issues with a JQL query and push story points back.</li>
        </ul>

        <Link to="/" className="font-semibold underline">
          Create a table
        </Link>
      </div>
    </Layout>
  );
};

export default About;
