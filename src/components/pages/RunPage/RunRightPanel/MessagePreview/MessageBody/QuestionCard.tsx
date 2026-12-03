import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import type { QuestionSpec } from '@shared/types';
import { emojify } from '../../../../../../utils/messageText';
import { ButtonPill } from './SlackBlocks';
import styles from './MessageBody.classes';

const QuestionCard = ({ questions }: { questions: QuestionSpec[] }) => {
  const { t } = useTranslation();

  return (
    <div className={styles.question}>
      {questions.map((question, index) => {
        const choiceClassName = classNames(styles.choice, question.multiSelect && styles.checkbox);
        return (
          <div key={index} className={styles.questionBlock}>
            {question.header && <span className={styles.questionHeader}>{question.header}</span>}
            <p className={styles.questionText}>{emojify(question.question)}</p>
            <ul className={styles.options}>
              {question.options.map((option) => (
                <li key={option.label} className={styles.option}>
                  <span className={choiceClassName} aria-hidden />
                  <span>
                    <span className={styles.optionLabel}>{emojify(option.label)}</span>
                    {option.description && (
                      <span className={styles.optionDescription}>{option.description}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            <span className={styles.freeText}>{t('messagePreview.question.ownAnswer')}</span>
          </div>
        );
      })}
      <ButtonPill label={t('messagePreview.question.submit')} style="primary" />
    </div>
  );
};

export default QuestionCard;
