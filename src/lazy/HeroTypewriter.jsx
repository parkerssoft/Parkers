// Typing effect in the home page heading, loaded after the first paint (the page shows the first
// phrase until it arrives).
import { TypeAnimation } from 'react-type-animation'

export default function HeroTypewriter() {
  return (
    <TypeAnimation
      sequence={[
        'Lowest Interest Home Loans',
        2000,
        'Quick Business Loans',
        2000,
        'Instant Personal Loans',
        2000,
        'High-Value Loan Against Property',
        2000,
        'Complete Family & Health Insurance',
        2000,
      ]}
      wrapper="span"
      speed={50}
      repeat={Infinity}
    />
  )
}
