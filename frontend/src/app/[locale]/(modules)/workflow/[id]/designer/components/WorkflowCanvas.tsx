'use client';

import React, { forwardRef } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  BackgroundVariant,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { MultiHandleNode } from '@/components/workflow/CustomNode';

const nodeTypes = { custom: MultiHandleNode };

interface WorkflowCanvasProps {
  nodes: any[];
  edges: any[];
  onNodesChange: any;
  onEdgesChange: any;
  onConnect: (params: any) => void;
  onReconnect: (oldEdge: any, newConnection: any) => void;
  onNodeClick: (_: any, node: any) => void;
  onEdgeClick: (_: any, edge: any) => void;
  onPaneClick: () => void;
  onDragOver: (event: any) => void;
  onDrop: (event: any) => void;
}

export const WorkflowCanvas = forwardRef<HTMLDivElement, WorkflowCanvasProps>((props, ref) => {
  return (
            <div className="h-full w-full relative" ref={ref}>
              <ReactFlow
                nodeTypes={nodeTypes}
                nodes={props.nodes}
                edges={props.edges}
                onNodesChange={props.onNodesChange}
                onEdgesChange={props.onEdgesChange}
                onConnect={props.onConnect}
                onReconnect={props.onReconnect}
                onNodeClick={props.onNodeClick}
                onEdgeClick={props.onEdgeClick}
                onPaneClick={props.onPaneClick}
                onDragOver={props.onDragOver}
                onDrop={props.onDrop}
                defaultEdgeOptions={{ 
                  type: 'smoothstep', 
                  style: { strokeWidth: 2, stroke: '#8993a4' },
                  markerEnd: { type: MarkerType.ArrowClosed, color: '#8993a4' }
                }}
                fitView
              >
                <Controls />
                <MiniMap />
                <Background variant={BackgroundVariant.Dots} gap={16} size={1.5} color="#c1c7d0" />
              </ReactFlow>
            </div>
  );
});
WorkflowCanvas.displayName = 'WorkflowCanvas';