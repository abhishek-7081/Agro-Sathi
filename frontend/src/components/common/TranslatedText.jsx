import { useDynamicTranslation } from '../../context/LanguageContext';

export default function TranslatedText({ text }) {
  const translated = useDynamicTranslation(text);
  return <>{translated}</>;
}
