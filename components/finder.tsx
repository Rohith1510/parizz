'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { recipients, interests, label, filterUrl } from '@/lib/domain';
import { Icon } from './icon';
export function Finder() {
  const [step, setStep] = useState(0),
    [recipient, setRecipient] = useState(''),
    [interest, setInterest] = useState(''),
    [budget, setBudget] = useState('');
  const router = useRouter();
  const heading = useRef<HTMLHeadingElement>(null);
  const options = step === 0 ? recipients : step === 1 ? interests : ['500', '1000', '2000', ''];
  const selected = step === 0 ? recipient : step === 1 ? interest : budget;
  function move(next: number) {
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }
  return (
    <div className="finder-workbench">
      <div className="finder-top">
        <span>Question {step + 1} of 3</span>
      </div>
      <h2 ref={heading} tabIndex={-1}>
        {['Who are we celebrating?', 'What’s their thing?', 'What feels right to spend?'][step]}
      </h2>
      <p>
        {
          [
            'A person, not a shopping list.',
            'Pick the interest that sounds most like them.',
            'Thoughtful doesn’t have to mean expensive.',
          ][step]
        }
      </p>
      <fieldset className="finder-choices">
        <legend className="visually-hidden">{['Recipient', 'Interest', 'Budget'][step]}</legend>
        {options.map((value) => (
          <label className="choice" key={value}>
            <input
              type="radio"
              name={'finder-' + step}
              value={value}
              checked={selected === value}
              onChange={() => {
                if (step === 0) setRecipient(value);
                else if (step === 1) setInterest(value);
                else setBudget(value);
              }}
            />
            <span>
              {step === 2
                ? value
                  ? 'Under ₹' + Number(value).toLocaleString('en-IN')
                  : 'Any budget'
                : label(value)}
            </span>
          </label>
        ))}
      </fieldset>
      <div className="finder-bottom">
        {step > 0 ? (
          <button className="text-button" onClick={() => move(step - 1)}>
            <Icon name="back" size={17} />
            Back
          </button>
        ) : (
          <span />
        )}
        <button
          className="btn primary"
          disabled={step < 2 && !selected}
          onClick={() => {
            if (step < 2) move(step + 1);
            else
              router.push(
                filterUrl(
                  {
                    recipient: recipient as (typeof recipients)[number],
                    interest: interest as (typeof interests)[number],
                    budget: budget as '500' | '1000' | '2000' | '',
                  },
                  '/finder',
                ) + '&results=1',
              );
          }}
        >
          {step === 2 ? 'Find their gift' : 'Next question'}
        </button>
      </div>
    </div>
  );
}
