// content for about section
import { Highlighter } from '@/components/Highlighter';
import { HighlighterRef } from '@/components/sections/AboutSection';
import React from 'react';

export const getTexts = (
  textLeftRef: React.RefObject<HTMLHeadingElement | null>,
  textRightRef: React.RefObject<HTMLHeadingElement | null>
) => [
    { ref: textLeftRef, text: 'AIML', top: 'min-[320px]:top-5 md:top-15' },
    {
      ref: textRightRef,
      text: 'Engineer',
      top: 'min-[320px]:top-12 sm:top-20 md:top-35',
    },
  ];

export const getFlowers = (
  flowerRef1: React.RefObject<HTMLDivElement | null>,
  flowerRef2: React.RefObject<HTMLDivElement | null>,
  flowerRef3: React.RefObject<HTMLDivElement | null>
) =>
  [
    { ref: flowerRef1, variant: 'one', size: 120, position: 'top-0 left-10' },
    {
      ref: flowerRef2,
      variant: 'two',
      size: 140,
      position: '-bottom-20 left-15',
    },
    {
      ref: flowerRef3,
      variant: 'three',
      size: 150,
      position: 'bottom-0 -right-20',
    },
  ] as const;

export const getAboutItems = (
  highlightLocation: React.RefObject<HighlighterRef | null>,
  highlightTech: React.RefObject<HighlighterRef | null>
) => [
    {
      label: 'Name:',
      value: 'Anish Landage',
    },
    {
      label: 'Location:',
      value: (
        <Highlighter
          ref={highlightLocation}
          color='#78c2ff'
          action='box'
          className='inline-block sm:block sm:w-fit'
        >
          Ichalkaranji, Maharashtra, India
        </Highlighter>
      ),
    },
    {
      label: 'Experience:',
      value: (
        <>
          Software engineer<span className='font-holtwood'></span>
        </>
      ),
    },
    {
      label: 'Core tech stack:',
      value: (
        <Highlighter
          ref={highlightTech}
          color='#f278ff8b'
          action='highlight'
          className='inline sm:block sm:w-fit'
        >
          Python, React.js, Next.js, TypeScript, Node.js, <br /> SQL, GenAI
        </Highlighter>
      ),
    },
  ];

export const getHobbies = (
  highlightReading: React.RefObject<HighlighterRef | null>,
  highlightMovies: React.RefObject<HighlighterRef | null>
) => [
    {
      label: 'Hobbies:',
      value: (
        <>
          <a
            href='https://www.goodreads.com/user/show/179076193-mariia-s'
            target='_blank'
            rel='noopener noreferrer'
            className='hover:font-bold transition-all duration-300 read'
          >
            <Highlighter ref={highlightReading} color='#369f36bb'>
              Listening to music
            </Highlighter>
          </a>
          ,{' '}
          <a
            href='https://letterboxd.com/'
            target='_blank'
            rel='noopener noreferrer'
            className='hover:font-bold transition-all duration-300 watch'
          >
            <Highlighter ref={highlightMovies} color='#ffeb78'>
              watching movies
            </Highlighter>
          </a>
          , and traveling
        </>
      ),
    },
  ];
