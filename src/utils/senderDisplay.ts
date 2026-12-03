/** Friendly display labels; saved sender keys and Slack identities stay unchanged. */
const SAMPLE_PEOPLE: Record<string, string> = {
  ashley: 'Ashley Evans',
  brenda: 'Brenda Chen',
  cindy: 'Cindy Morgan',
  admin: 'Alex Morgan',
};
export const senderDisplayName = (sender: string, names: Record<string, string> = {}, role?: string) => {
  const person = role !== 'agent' && role !== 'app' && !/agent$/i.test(sender);
  const name = names[sender] || (person ? SAMPLE_PEOPLE[sender.toLowerCase()] : undefined) || sender;
  return name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/_/g, ' ').replace(/\b[a-z]/g, letter => letter.toUpperCase()).trim();
};
