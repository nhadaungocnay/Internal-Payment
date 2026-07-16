import React, { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { ajvResolver } from '@hookform/resolvers/ajv';
import { Form, Input, InputNumber, Switch, Select, Button } from 'antd';

export interface DynamicSchemaFormProps {
  schema: any;
  uiSchema?: any;
  onSubmit: (data: any) => void;
  initialData?: any;
}

export const DynamicSchemaForm: React.FC<DynamicSchemaFormProps> = ({
  schema,
  uiSchema = {},
  onSubmit,
  initialData,
}) => {
  const { control, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: ajvResolver(schema),
    defaultValues: initialData,
  });

  useEffect(() => {
    reset(initialData);
  }, [initialData, reset]);

  const properties = schema.properties || {};

  const renderField = (key: string, fieldSchema: any) => {
    const isRequired = schema.required?.includes(key);
    const label = fieldSchema.title || key;
    const error = errors[key];
    const errorMessage = error?.message as string | undefined;

    let fieldComponent = <Input />;

    if (fieldSchema.enum) {
      fieldComponent = (
        <Select allowClear data-testid={`field-${key}`}>
          {fieldSchema.enum.map((val: string) => (
            <Select.Option key={val} value={val}>{val}</Select.Option>
          ))}
        </Select>
      );
    } else {
      switch (fieldSchema.type) {
        case 'string':
          fieldComponent = <Input data-testid={`field-${key}`} />;
          break;
        case 'integer':
        case 'number':
          fieldComponent = <InputNumber style={{ width: '100%' }} data-testid={`field-${key}`} />;
          break;
        case 'boolean':
          fieldComponent = <Switch data-testid={`field-${key}`} />;
          break;
        case 'array':
          if (fieldSchema.items?.enum) {
            fieldComponent = (
              <Select mode="multiple" allowClear data-testid={`field-${key}`}>
                {fieldSchema.items.enum.map((val: string) => (
                  <Select.Option key={val} value={val}>{val}</Select.Option>
                ))}
              </Select>
            );
          } else {
             fieldComponent = <Select mode="tags" allowClear data-testid={`field-${key}`} />;
          }
          break;
        default:
          fieldComponent = <Input data-testid={`field-${key}`} />;
      }
    }

    return (
      <Form.Item
        key={key}
        label={label}
        required={isRequired}
        validateStatus={error ? 'error' : ''}
        help={errorMessage}
        htmlFor={`field-${key}`}
      >
        <Controller
          name={key}
          control={control}
          render={({ field }) => {
            if (fieldSchema.type === 'boolean') {
               return React.cloneElement(fieldComponent, { 
                 ...field, 
                 checked: field.value,
                 id: `field-${key}`
               });
            }
            return React.cloneElement(fieldComponent, { ...field, id: `field-${key}` });
          }}
        />
      </Form.Item>
    );
  };

  return (
    <Form layout="vertical" onFinish={handleSubmit(onSubmit)} data-testid="dynamic-schema-form">
      {Object.entries(properties).map(([key, value]) => renderField(key, value))}
      <Form.Item>
        <Button type="primary" htmlType="submit" data-testid="submit-btn">
          Submit
        </Button>
      </Form.Item>
    </Form>
  );
};

export default DynamicSchemaForm;
