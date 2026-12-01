import type { AttributeControlType, ChartAttributeSpec } from './types';

type ControlDetails = Pick<ChartAttributeSpec, 'label' | 'options' | 'min' | 'max' | 'step'>;
type SelectOption = NonNullable<ChartAttributeSpec['options']>[number];
type RangeBounds = Required<Pick<ChartAttributeSpec, 'min' | 'max' | 'step'>>;

/** Defines the controls in one Attributes & Config category. */
export function createAttributeControls(category: ChartAttributeSpec['category']) {
  const define = <T>(control: AttributeControlType) => (
    configPath: string,
    attrName: string,
    defaultValue: T,
    description: string,
    details: ControlDetails = {}
  ): ChartAttributeSpec => ({
    configPath,
    attrName,
    category,
    control,
    description,
    defaultValue,
    ...details
  });

  const select = define<string>('select');
  const range = define<number>('range');

  return {
    toggle: define<boolean>('boolean'),
    text: define<string>('text'),
    color: define<string>('color'),
    select(
      configPath: string,
      attrName: string,
      defaultValue: string,
      description: string,
      choices: Array<string | SelectOption>,
      label?: string
    ): ChartAttributeSpec {
      const options = choices.map(choice => typeof choice === 'string'
        ? { label: choice, value: choice }
        : choice);
      return select(configPath, attrName, defaultValue, description, {
        options,
        ...(label === undefined ? {} : { label })
      });
    },
    range(
      configPath: string,
      attrName: string,
      defaultValue: number,
      description: string,
      bounds: RangeBounds
    ): ChartAttributeSpec {
      return range(configPath, attrName, defaultValue, description, bounds);
    }
  };
}
