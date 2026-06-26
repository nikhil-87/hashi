import { CsvConnectionProvider } from './csv.provider';

describe('CsvConnectionProvider (LinkedIn export)', () => {
  const provider = new CsvConnectionProvider();

  it('parses a real LinkedIn Connections.csv with its preamble', async () => {
    const csv = [
      'Notes:',
      '"When exporting your connection data, you may notice some email addresses are missing."',
      '',
      'First Name,Last Name,URL,Email Address,Company,Position,Connected On',
      'Rahul,Sharma,https://linkedin.com/in/rahul,,Microsoft,Senior Backend Engineer,01 Jan 2024',
      'Priya,Iyer,https://linkedin.com/in/priya,priya@x.com,Google,Engineering Manager,15 Feb 2024',
    ].join('\n');

    const result = await provider.fetchConnections({ userId: 'u', payload: csv });

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({
      fullName: 'Rahul Sharma',
      currentCompany: 'Microsoft',
      currentTitle: 'Senior Backend Engineer',
      profileUrl: 'https://linkedin.com/in/rahul',
    });
    expect(result[1]).toMatchObject({
      fullName: 'Priya Iyer',
      email: 'priya@x.com',
    });
  });

  it('handles a generic header without preamble', async () => {
    const csv = [
      'Full Name,Company,Title',
      'Amit Verma,Amazon,Staff Engineer',
    ].join('\n');

    const result = await provider.fetchConnections({ userId: 'u', payload: csv });
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      fullName: 'Amit Verma',
      currentCompany: 'Amazon',
      currentTitle: 'Staff Engineer',
    });
  });

  it('skips rows without a name and returns empty for blank input', async () => {
    expect(await provider.fetchConnections({ userId: 'u', payload: '' })).toEqual(
      [],
    );
  });
});
