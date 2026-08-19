import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import DynamicSchemaForm from './DynamicSchemaForm';

// Mock matchMedia for AntD
window.matchMedia = window.matchMedia || function() {
  return {
    matches: false,
    addListener: function() {},
    removeListener: function() {}
  };
};

const mockSchema = {
  type: 'object',
  properties: {
    username: { type: 'string', title: 'Username' },
    age: { type: 'integer', title: 'Age' },
    isActive: { type: 'boolean', title: 'Active' },
    role: { type: 'string', enum: ['admin', 'user'], title: 'Role' },
  },
  required: ['username', 'age']
};

describe('DynamicSchemaForm Component', () => {
  it('renders correctly based on schema', () => {
    render(<DynamicSchemaForm schema={mockSchema} onSubmit={jest.fn()} />);
    
    // Check fields are rendered
    expect(screen.getByLabelText(/Username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Age/i)).toBeInTheDocument();
  });

  it('validates required fields', async () => {
    const handleSubmit = jest.fn();
    render(<DynamicSchemaForm schema={mockSchema} onSubmit={handleSubmit} />);
    
    // Submit without filling
    fireEvent.submit(screen.getByTestId('dynamic-schema-form'));
    
    // Expect validation errors
    await waitFor(() => {
      expect(screen.getByText(/must have required property 'username'/i)).toBeInTheDocument();
      expect(screen.getByText(/must have required property 'age'/i)).toBeInTheDocument();
    });
    
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it('submits valid data', async () => {
    const handleSubmit = jest.fn();
    render(<DynamicSchemaForm schema={mockSchema} onSubmit={handleSubmit} />);
    
    // Fill data
    fireEvent.change(screen.getByLabelText(/Username/i), { target: { value: 'testuser' } });
    
    // For Antd InputNumber, it can be tricky to test. 
    // We will simulate change
    const ageInput = screen.getByLabelText(/Age/i);
    fireEvent.change(ageInput, { target: { value: '25' } });
    
    // Submit
    fireEvent.submit(screen.getByTestId('dynamic-schema-form'));
    
    // Wait for submission
    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          username: 'testuser',
          age: 25
        }),
        expect.anything()
      );
    });
  });
});
