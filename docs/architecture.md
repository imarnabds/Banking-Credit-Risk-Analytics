# Solution Architecture

The diagram below maps the complete data flow from the raw Lending Club dataset through the Python ETL pipeline, MySQL data warehouse, SQL analytical views, and into the Power BI executive dashboard.


```mermaid
flowchart TD
    %% Professional Styling
    classDef sourceData fill:#EAEAEA,stroke:#707070,stroke-width:2px,rx:5px,ry:5px,color:#333333;
    classDef pythonProc fill:#306998,stroke:#FFD43B,stroke-width:2px,rx:5px,ry:5px,color:#FFFFFF;
    classDef mysqlDb fill:#00758F,stroke:#F29111,stroke-width:2px,rx:5px,ry:5px,color:#FFFFFF;
    classDef powerBi fill:#F2C811,stroke:#333333,stroke-width:2px,rx:5px,ry:5px,color:#333333;
    classDef businessInsights fill:#107C41,stroke:#000000,stroke-width:2px,rx:20px,ry:20px,color:#FFFFFF;
    classDef subgraphStyle fill:#F9F9F9,stroke:#CCCCCC,stroke-width:1px,stroke-dasharray: 5 5;

    %% Source
    A[(Raw Lending Club \n Dataset)]:::sourceData
    
    %% Processing Subgraph
    subgraph Python_Processing [Python Data Pipeline]
        direction TB
        B(Python Data Cleaning):::pythonProc
        C(Feature Engineering):::pythonProc
    end
    
    %% Database Subgraph
    subgraph SQL_Warehouse [Data Warehouse]
        direction TB
        D[(MySQL Database)]:::mysqlDb
        E(SQL Analytical Views):::mysqlDb
    end
    
    %% Visualization Subgraph
    subgraph Presentation [Reporting & Analytics]
        direction TB
        F[Power BI Dashboard]:::powerBi
        G(((Business Insights))):::businessInsights
    end

    %% Connections
    A ==>|CSV / Raw Data| B
    B ==>|Cleaned Data| C
    C ==>|SQL Insert / Load| D
    D ==>|Query| E
    E ==>|DirectQuery / Import| F
    F ==>|Actionable Metrics| G

    %% Apply subgraph styling
    class Python_Processing,SQL_Warehouse,Presentation subgraphStyle;
```
