import type { ReactNode } from 'react';
import classNames from 'classnames';
import type { SlackBlock } from '@shared/types';
import { emojify } from '../../../../../../utils/messageText';
import type { SlackNames } from '../../../../../../utils/slackNames';
import Mrkdwn from './Mrkdwn';
import styles from './MessageBody.classes';

interface TextObject {
  type?: string;
  text?: string;
}

const SlackText = ({ value, names }: { value?: TextObject; names: SlackNames }) => {
  if (!value?.text) return null;
  return value.type === 'mrkdwn' ? (
    <Mrkdwn text={value.text} names={names} />
  ) : (
    <>{emojify(value.text)}</>
  );
};

export const ButtonPill = ({ label, style }: { label: string; style?: string }) => {
  const buttonClassName = classNames(
    styles.button,
    style === 'primary' && styles.buttonPrimary,
    style === 'danger' && styles.buttonDanger,
  );
  return <span className={buttonClassName}>{emojify(label)}</span>;
};

const unicodeEmoji = (unicode?: string) =>
  unicode ? String.fromCodePoint(...unicode.split('-').map((hex) => parseInt(hex, 16))) : '';

const RichInline = ({ element, names }: { element: SlackBlock; names: SlackNames }) => {
  const style = element.style ?? {};
  let content: ReactNode;
  if (element.type === 'link') {
    content = (
      <a className={styles.link} href={element.url} target="_blank" rel="noopener">
        {element.text ?? element.url}
      </a>
    );
  } else if (element.type === 'emoji') {
    content = unicodeEmoji(element.unicode) || emojify(`:${element.name}:`);
  } else if (element.type === 'user') {
    content = (
      <span className={styles.mention}>
        @{names.mentionNames[element.user_id] ?? element.user_id}
      </span>
    );
  } else if (element.type === 'channel') {
    content = (
      <span className={styles.mention}>
        #{names.channelNames[element.channel_id] ?? element.channel_id}
      </span>
    );
  } else {
    content = element.text ?? '';
  }

  if (style.code) content = <code className={styles.code}>{content}</code>;
  if (style.strike) content = <s>{content}</s>;
  if (style.italic) content = <em>{content}</em>;
  if (style.bold) content = <strong>{content}</strong>;
  return <>{content}</>;
};

const RichSection = ({ elements, names }: { elements?: SlackBlock[]; names: SlackNames }) => (
  <>
    {(elements ?? []).map((element, index) => (
      <RichInline key={index} element={element} names={names} />
    ))}
  </>
);

const RichText = ({ block, names }: { block: SlackBlock; names: SlackNames }) => (
  <div className={styles.text}>
    {(block.elements as SlackBlock[] | undefined)?.map((element, index) => {
      if (element.type === 'rich_text_list') {
        const List = element.style === 'ordered' ? 'ol' : 'ul';
        return (
          <List key={index} className={styles.list}>
            {(element.elements as SlackBlock[]).map((item, itemIndex) => (
              <li key={itemIndex}>
                <RichSection elements={item.elements} names={names} />
              </li>
            ))}
          </List>
        );
      }
      if (element.type === 'rich_text_preformatted') {
        return (
          <pre key={index} className={styles.pre}>
            <RichSection elements={element.elements} names={names} />
          </pre>
        );
      }
      if (element.type === 'rich_text_quote') {
        return (
          <blockquote key={index} className={styles.quote}>
            <RichSection elements={element.elements} names={names} />
          </blockquote>
        );
      }
      return <RichSection key={index} elements={element.elements} names={names} />;
    })}
  </div>
);

const Block = ({ block, names }: { block: SlackBlock; names: SlackNames }) => {
  switch (block.type) {
    case 'header':
      return (
        <p className={styles.header}>
          <SlackText value={block.text} names={names} />
        </p>
      );
    case 'section':
      return (
        <div className={styles.section}>
          {block.text && (
            <p className={styles.text}>
              <SlackText value={block.text} names={names} />
            </p>
          )}
          {Array.isArray(block.fields) && (
            <div className={styles.fields}>
              {(block.fields as TextObject[]).map((field, index) => (
                <p key={index} className={styles.text}>
                  <SlackText value={field} names={names} />
                </p>
              ))}
            </div>
          )}
          {block.accessory?.type === 'button' && (
            <ButtonPill label={block.accessory.text?.text ?? ''} style={block.accessory.style} />
          )}
        </div>
      );
    case 'context':
      return (
        <p className={styles.context}>
          {(block.elements as TextObject[] | undefined)?.map((element, index) => (
            <span key={index}>
              <SlackText value={element} names={names} />{' '}
            </span>
          ))}
        </p>
      );
    case 'divider':
      return <hr className={styles.divider} />;
    case 'actions':
      return (
        <div className={styles.actions}>
          {(block.elements as SlackBlock[] | undefined)
            ?.filter((element) => element.type === 'button')
            .map((element, index) => (
              <ButtonPill key={index} label={element.text?.text ?? ''} style={element.style} />
            ))}
        </div>
      );
    case 'image':
      return <img className={styles.image} src={block.image_url} alt={block.alt_text ?? ''} />;
    case 'rich_text':
      return <RichText block={block} names={names} />;
    default:
      return null;
  }
};

const SlackBlocks = ({ blocks, names }: { blocks: SlackBlock[]; names: SlackNames }) => (
  <div className={styles.blocks}>
    {blocks.map((block, index) => (
      <Block key={index} block={block} names={names} />
    ))}
  </div>
);

export default SlackBlocks;
