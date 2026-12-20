import { BytesPipeStandalone } from './bytes.pipe';

describe('BytesPipe', () => {
  it('create an instance', () => {
    const pipe = new BytesPipeStandalone();
    expect(pipe).toBeTruthy();
  });
});
